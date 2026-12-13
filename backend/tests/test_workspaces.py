from time import time
from unittest.mock import AsyncMock
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_current_user
from app.api.v1.snapshots import store
from app.core.exceptions import AppError
from app.main import app
from app.schemas.auth import AuthenticatedUser


@pytest.fixture
def workspace_api():
    identifier = str(uuid4())
    workspace = {
        "id": identifier,
        "handle": "synthetic_account",
        "display_name": "Synthetic",
        "created_at": "2026-01-01T00:00:00Z",
        "last_accessed_at": None,
        "explicit_workspace": True,
    }
    database = AsyncMock()
    database.owner = str(uuid4())
    app.dependency_overrides[store] = lambda: database
    app.dependency_overrides[get_current_user] = lambda: AuthenticatedUser(
        user_id=database.owner,
        password_authenticated_at=int(time()),
    )
    with TestClient(app) as client:
        yield client, database, workspace
    app.dependency_overrides.clear()


def test_list_is_owner_scoped_and_private(workspace_api):
    client, database, workspace = workspace_api
    database.request.return_value = [workspace]
    response = client.get("/api/v1/workspaces?limit=1&offset=5")
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-store"
    params = database.request.call_args.args[2]
    assert params["owner_id"] == "eq." + database.owner
    assert params["limit"] == 1 and params["offset"] == 5
    assert client.get("/api/v1/workspaces?limit=101").status_code == 422


def test_create_edit_and_access(workspace_api):
    client, database, workspace = workspace_api
    database.request.side_effect = [workspace["id"], [workspace]]
    response = client.post("/api/v1/workspaces", json={"handle": workspace["handle"]})
    assert response.status_code == 201
    body = database.request.call_args_list[0].kwargs["body"]
    assert "owner_id" not in body and body["p_workspace"] is None
    database.request.side_effect = [[workspace], workspace["id"], [workspace]]
    response = client.patch(
        "/api/v1/workspaces/" + workspace["id"],
        json={
            "handle": "synthetic_renamed",
            "display_name": "Renamed",
        },
    )
    assert response.status_code == 200
    database.request.side_effect = [[workspace], True, [workspace]]
    assert client.post(f"/api/v1/workspaces/{workspace['id']}/access").status_code == 200


def test_foreign_workspace_mutations_never_reach_rpc(workspace_api):
    client, database, workspace = workspace_api
    database.request.return_value = []
    for method, suffix, payload in (
        ("get", "", None),
        ("patch", "", {"handle": "synthetic"}),
        ("post", "/access", None),
        ("post", "/delete", {"confirmation": workspace["handle"]}),
    ):
        response = getattr(client, method)(
            f"/api/v1/workspaces/{workspace['id']}{suffix}",
            **({"json": payload} if payload else {}),
        )
        assert response.status_code == 404
    assert all(call.args[0] == "GET" for call in database.request.call_args_list)


def test_invalid_input_and_collision(workspace_api):
    client, database, _ = workspace_api
    for payload in (
        {"handle": "../evil"},
        {"handle": "valid", "owner_id": str(uuid4())},
        {"handle": "valid", "display_name": "x" * 81},
    ):
        assert client.post("/api/v1/workspaces", json=payload).status_code == 422
    database.request.assert_not_called()
    database.request.side_effect = AppError("Duplicate", "duplicate_snapshot", 409)
    response = client.post("/api/v1/workspaces", json={"handle": "synthetic"})
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "duplicate_workspace"


def test_deletion_confirmation_and_recent_password(workspace_api):
    client, database, workspace = workspace_api
    path = f"/api/v1/workspaces/{workspace['id']}/delete"
    database.request.return_value = [workspace]
    assert client.post(path, json={"confirmation": "wrong"}).status_code == 422
    assert all(call.args[0] == "GET" for call in database.request.call_args_list)
    database.request.side_effect = [[workspace], True]
    assert client.post(path, json={"confirmation": workspace["handle"]}).status_code == 200
    for timestamp in (None, int(time()) - 301, int(time()) + 60):
        app.dependency_overrides[get_current_user] = lambda value=timestamp: AuthenticatedUser(
            user_id=database.owner,
            password_authenticated_at=value,
        )
        database.request.reset_mock()
        assert client.post(path, json={"confirmation": workspace["handle"]}).status_code == 403
        database.request.assert_not_called()


def test_delete_all_is_explicit_and_owner_derived(workspace_api):
    client, database, _ = workspace_api
    path = "/api/v1/workspaces/delete-all/confirm"
    assert client.post(path, json={"confirmation": "DELETE"}).status_code == 422
    database.request.assert_not_called()
    database.request.return_value = 2
    response = client.post(path, json={"confirmation": "DELETE ALL ANALYTICS"})
    assert response.status_code == 200 and response.json()["workspace_count"] == 2
    assert database.request.call_args.kwargs["body"] == {"p_confirmation": "DELETE ALL ANALYTICS"}


def test_anonymous_workspace_requests_are_rejected():
    with TestClient(app) as client:
        for method, path, body in (
            ("get", "/api/v1/workspaces", None),
            ("post", "/api/v1/workspaces", {"handle": "synthetic"}),
            (
                "post",
                "/api/v1/workspaces/delete-all/confirm",
                {"confirmation": "DELETE ALL ANALYTICS"},
            ),
        ):
            response = getattr(client, method)(path, **({"json": body} if body else {}))
            assert response.status_code == 401


def test_snapshot_listing_requires_owned_workspace(workspace_api):
    client, database, workspace = workspace_api
    database.request.return_value = []
    response = client.get("/api/v1/snapshots?workspace=" + workspace["id"])
    assert response.status_code == 404
    database.snapshots.assert_not_called()
    database.request.return_value = [workspace]
    database.snapshots.return_value = []
    assert client.get("/api/v1/snapshots?workspace=" + workspace["id"]).status_code == 200
    database.snapshots.assert_awaited_once_with(50, 0, UUID(workspace["id"]))


def test_overview_is_scoped_and_selects_latest_metadata(workspace_api):
    client, database, workspace = workspace_api
    database.request.side_effect = [[workspace], [{"id": "synthetic-latest"}]]
    response = client.get(f'/api/v1/workspaces/{workspace["id"]}/overview')
    assert response.status_code == 200
    assert response.json()["id"] == "synthetic-latest"
    assert response.headers["cache-control"] == "no-store"
    params = database.request.call_args.args[2]
    assert params["dataset_id"] == "eq." + workspace["id"]
    assert params["owner_id"] == "eq." + database.owner
    assert params["limit"] == 1 and params["order"].startswith("export_date.desc")
    database.request.side_effect = [[workspace], []]
    assert client.get(f'/api/v1/workspaces/{workspace["id"]}/overview').json() is None
    database.request.side_effect = [[]]
    assert client.get(f'/api/v1/workspaces/{workspace["id"]}/overview').status_code == 404


def test_save_uses_stable_workspace_identity(workspace_api):
    client, database, workspace = workspace_api
    identifier = str(uuid4())
    database.request.side_effect = [[workspace], identifier]
    database.detail.return_value = {
        "id": identifier,
        "dataset_id": workspace["id"],
        "export_date": "2026-01-01",
        "uploaded_at": "2026-01-02T00:00:00Z",
        "follower_count": 1,
        "following_count": 0,
        "mutual_count": 0,
        "validation_status": "warnings",
        "parser_version": "3.1",
        "warnings": [],
        "instagram_datasets": {"handle": workspace["handle"]},
    }
    response = client.post(
        "/api/v1/snapshots",
        headers={
            "X-Instagram-Workspace": workspace["id"],
            "X-Instagram-Account": workspace["handle"],
            "X-Export-Date": "2026-01-01",
        },
        json=[
            {"name": "followers_1.json", "content": '[{"title":"synthetic"}]'},
            {"name": "following.json", "content": "[]"},
        ],
    )
    assert response.status_code == 200
    call = database.request.call_args
    assert call.args[1] == "rpc/save_instagram_workspace_snapshot"
    assert call.kwargs["body"]["p_workspace"] == workspace["id"]
    assert "p_handle" not in call.kwargs["body"]
