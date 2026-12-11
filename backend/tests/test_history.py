from datetime import date
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.api.v1.snapshots import store
from app.core.exceptions import AppError
from app.main import app
from app.services.history import compare, snapshot_records


def snapshot(identifier, day, dataset="account"):
    return {"id": identifier, "dataset_id": dataset, "export_date": day, "warnings": []}


def records(followers, following):
    return [
        {"username": n, "direction": d}
        for d, names in (("follower", followers), ("following", following))
        for n in names
    ]


def test_known_history():
    result = compare(
        snapshot("a", "2026-01-01"),
        snapshot("b", "2026-02-01"),
        records(["alpha", "beta"], ["alpha", "gamma"]),
        records(["beta", "delta"], ["beta", "gamma", "delta"]),
    )
    assert result["counts"]["new_followers"] == 1
    assert result["changes"]["lost_followers"] == ["alpha"]
    assert result["counts"]["retained_followers"] == 1
    assert result["counts"]["newly_mutual"] == 2
    assert result["net_follower_growth"] == 0
    assert result["net_following_growth"] == 1
    assert result["retention_percentage"] == 50
    assert result["total_relationship_changes"] == 5


def test_empty_and_invalid_comparisons():
    old, new = snapshot("a", "2026-01-01"), snapshot("b", "2026-02-01")
    result = compare(old, new, [], records(["alpha"], []))
    assert result["follower_growth_percentage"] is None
    assert result["retention_percentage"] is None
    for invalid in [
        snapshot("a", "2026-02-01"),
        snapshot("b", "2026-01-01"),
        snapshot("b", "2026-02-01", "other"),
    ]:
        with pytest.raises(AppError):
            compare(old, invalid, [], [])


def test_fingerprint():
    a = {
        "username": "ALPHA",
        "category": "Mutual",
        "follower_timestamp": 1,
        "following_timestamp": 2,
    }
    b = {"username": "beta", "category": "Not following back", "following_timestamp": None}
    before = snapshot_records({"accounts": [a, b], "invalid": 0})
    after = snapshot_records({"accounts": [b, a], "invalid": 0})
    assert before == after
    assert len(before[1]) == 64
    assert before[0][0]["username"] == "alpha"


def test_large_history_and_zero_net():
    names = [f"synthetic_{index}" for index in range(10000)]
    result = compare(
        snapshot("a", "2026-01-01"),
        snapshot("b", "2026-02-01"),
        records(names, names),
        records(names[1:] + ["synthetic_new"], names),
    )
    assert result["counts"]["retained_followers"] == 9999
    assert result["counts"]["new_followers"] == 1
    assert result["counts"]["lost_followers"] == 1
    assert result["net_follower_growth"] == 0


def test_snapshot_create_parses_export_before_database_write(monkeypatch):
    client = TestClient(app)
    identifier = str(uuid4())
    fake = AsyncMock()
    fake.request.return_value = identifier
    fake.detail.return_value = {
        "id": identifier,
        "dataset_id": str(uuid4()),
        "export_date": "2026-01-01",
        "uploaded_at": "2026-01-02T00:00:00Z",
        "follower_count": 1,
        "following_count": 0,
        "mutual_count": 0,
        "validation_status": "warnings",
        "parser_version": "3.1",
        "warnings": [],
        "instagram_datasets": {"handle": "synthetic"},
    }
    monkeypatch.setitem(app.dependency_overrides, store, lambda: fake)
    headers = {"X-Instagram-Account": "synthetic", "X-Export-Date": "2026-01-01"}
    response = client.post(
        "/api/v1/snapshots",
        headers=headers,
        json=[
            {"name": "followers_1.json", "content": '[{"title":"alpha"}]'},
            {"name": "following.json", "content": "[]"},
        ],
    )
    assert response.status_code == 200
    body = fake.request.call_args.kwargs["body"]
    assert body["p_records"] == [
        {
            "username": "alpha",
            "direction": "follower",
            "relationship_timestamp": None,
        }
    ]
    assert "owner_id" not in body
    fake.request.reset_mock()
    assert client.post("/api/v1/snapshots", headers=headers, json=[]).status_code == 422
    fake.request.assert_not_called()


def test_snapshot_endpoints_and_ownership(monkeypatch):
    client = TestClient(app)
    assert client.get("/api/v1/snapshots").status_code == 401
    fake = AsyncMock()
    fake.snapshots.return_value = []
    fake.detail.side_effect = AppError("Snapshot not found.", "snapshot_not_found", 404)
    monkeypatch.setitem(app.dependency_overrides, store, lambda: fake)
    assert client.get("/api/v1/snapshots").json() == []
    assert client.get("/api/v1/snapshots/not-a-uuid").status_code == 422
    assert client.delete("/api/v1/snapshots/" + str(uuid4())).status_code == 404
    assert client.get("/api/v1/snapshots?limit=101").status_code == 422
    response = client.post(
        "/api/v1/snapshots",
        json=[],
        headers={
            "X-Instagram-Account": "test",
            "X-Export-Date": str(date.today().replace(year=2099)),
        },
    )
    assert response.status_code == 422
    fake.request.assert_not_called()


def test_snapshot_delete_uses_atomic_owner_cleanup(monkeypatch):
    client = TestClient(app)
    identifier = str(uuid4())
    fake = AsyncMock()
    fake.detail.return_value = {"id": identifier}
    fake.request.return_value = True
    monkeypatch.setitem(app.dependency_overrides, store, lambda: fake)
    assert client.delete("/api/v1/snapshots/" + identifier).status_code == 200
    fake.request.assert_awaited_once_with(
        "POST", "rpc/delete_instagram_snapshot", body={"p_snapshot": identifier}
    )
    fake.request.return_value = False
    assert client.delete("/api/v1/snapshots/" + identifier).status_code == 404
