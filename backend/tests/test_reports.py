import csv
import io
import json
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.api.v1.snapshots import store
from app.main import app
from app.services.reports import csv_cell, relationship_rows, serialize_report


def synthetic_records():
    return [
        {"username": "alpha", "direction": "follower", "relationship_timestamp": 10},
        {"username": "beta", "direction": "follower", "relationship_timestamp": None},
        {"username": "alpha", "direction": "following", "relationship_timestamp": 20},
        {"username": "gamma", "direction": "following", "relationship_timestamp": 30},
    ]


def test_relationship_categories_filters_and_order():
    records = synthetic_records()
    expected = {
        "followers": ["alpha", "beta"],
        "following": ["alpha", "gamma"],
        "mutual": ["alpha"],
        "not_following_back": ["gamma"],
        "followers_only": ["beta"],
    }
    for category, names in expected.items():
        assert [row["username"] for row in relationship_rows(records, category)] == names
    assert [row["username"] for row in relationship_rows(records, "followers", order="desc")] == [
        "beta",
        "alpha",
    ]
    assert relationship_rows(records, "followers", "BETA")[0]["username"] == "beta"
    assert relationship_rows(records, "followers", since=11) == []
    assert len(relationship_rows(records, "following", since=20, until=20)) == 1


@pytest.mark.parametrize(
    "value",
    [
        '=HYPERLINK("https://evil.test")',
        "+1",
        "-formula",
        "@SUM(1)",
        "  =1",
        "\ttext",
        "\rtext",
        "\ntext",
        "\ufeff=1",
    ],
)
def test_csv_formula_injection(value):
    assert csv_cell(value) == "'" + value
    assert csv_cell(-12) == -12


def test_empty_unicode_and_large_reports():
    assert csv_cell("\ufeff \ufeff=1") == "'\ufeff \ufeff=1"
    content, media = serialize_report({"account_handle": "synthetic"}, [], "csv")
    parsed = list(csv.DictReader(io.StringIO(content.decode("utf-8-sig"))))
    assert media == "text/csv; charset=utf-8"
    assert len(parsed) == 1 and parsed[0]["record_type"] == "metadata"
    assert parsed[0]["record_count"] == "0"
    content, _ = serialize_report({}, [{"username": "用户_é", "value": "=1"}], "json")
    assert json.loads(content)["records"][0]["username"] == "用户_é"
    records = [{"username": f"synthetic_{index}"} for index in range(10000)]
    content, _ = serialize_report({}, records, "csv")
    assert (
        sum(
            row["record_type"] == "data"
            for row in csv.DictReader(io.StringIO(content.decode("utf-8-sig")))
        )
        == 10000
    )


@pytest.fixture
def reports_api():
    workspace_id, snapshot_id = str(uuid4()), str(uuid4())
    database = AsyncMock()
    database.owner = str(uuid4())
    workspace = {"id": workspace_id, "handle": "synthetic_account"}
    snapshot = {
        "id": snapshot_id,
        "dataset_id": workspace_id,
        "export_date": "2026-01-01",
        "parser_version": "3.1",
        "warnings": ["Synthetic warning"],
    }
    database.request.return_value = [workspace]
    database.detail.return_value = snapshot
    database.records.return_value = synthetic_records()
    app.dependency_overrides[store] = lambda: database
    with TestClient(app) as client:
        yield client, database, workspace, snapshot
    app.dependency_overrides.clear()


def test_private_report_headers_metadata_and_matching_filters(reports_api):
    client, database, workspace, snapshot = reports_api
    path = f"/api/v1/workspaces/{workspace['id']}/reports"
    response = client.post(
        path,
        json={
            "format": "json",
            "category": "followers",
            "snapshot_id": snapshot["id"],
            "search": "beta",
        },
    )
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["x-content-type-options"] == "nosniff"
    assert (
        response.headers["content-disposition"]
        == 'attachment; filename="followtrace_followers_2026-01-01.json"'
    )
    payload = response.json()
    assert payload["metadata"]["record_count"] == 1
    assert payload["metadata"]["warnings"] == snapshot["warnings"]
    assert payload["records"][0]["username"] == "beta"
    database.request.side_effect = [[workspace], {"records": payload["records"], "total": 1}]
    preview = client.get(
        f"/api/v1/workspaces/{workspace['id']}/snapshots/{snapshot['id']}"
        "/relationships?category=followers&search=beta"
    ).json()
    assert preview["records"] == payload["records"]
    assert database.request.call_args.kwargs["body"]["p_search"] == "beta"
    assert "owner_id" not in database.request.call_args.kwargs["body"]


def test_report_foreign_workspace_and_snapshot_denied(reports_api):
    client, database, workspace, snapshot = reports_api
    path = f"/api/v1/workspaces/{workspace['id']}/reports"
    database.request.return_value = []
    assert client.post(path, json={"snapshot_id": snapshot["id"]}).status_code == 404
    database.records.assert_not_called()
    database.request.return_value = [workspace]
    database.detail.return_value = {**snapshot, "dataset_id": str(uuid4())}
    assert client.post(path, json={"snapshot_id": snapshot["id"]}).status_code == 404
    database.records.assert_not_called()


def test_report_invalid_requests_and_relationship_pagination(reports_api):
    client, database, workspace, snapshot = reports_api
    path = f"/api/v1/workspaces/{workspace['id']}/reports"
    for payload in (
        {"category": "unknown"},
        {"format": "html"},
        {},
        {"category": "lost_followers"},
        {"category": "growth", "search": "alpha"},
        {"category": "growth", "snapshot_id": snapshot["id"]},
        {"snapshot_id": snapshot["id"], "since": 30, "until": 10},
        {"snapshot_id": snapshot["id"], "search": "*evil,(a)"},
    ):
        assert client.post(path, json=payload).status_code == 422
    database.request.side_effect = [[workspace], {"total": 2, "records": [{"username": "alpha"}]}]
    response = client.get(
        f"/api/v1/workspaces/{workspace['id']}/snapshots/{snapshot['id']}"
        "/relationships?category=followers&order=desc&limit=1&offset=1"
    )
    assert response.status_code == 200
    assert response.json()["total"] == 2 and response.json()["records"][0]["username"] == "alpha"
    database.records.assert_not_called()
    assert database.request.call_args.kwargs["body"]["p_offset"] == 1


def test_growth_pages_are_bounded_and_owner_scoped(reports_api):
    client, database, workspace, _ = reports_api
    database.request.side_effect = [
        [workspace],
        {"total": 101, "points": [], "offset": 90, "limit": 30},
    ]
    response = client.get(f"/api/v1/workspaces/{workspace['id']}/growth?offset=90&limit=30")
    assert response.status_code == 200 and response.json()["total"] == 101
    assert database.request.call_args.kwargs["body"] == {
        "p_workspace": workspace["id"],
        "p_offset": 90,
        "p_limit": 30,
    }
    database.records.assert_not_called()
    assert client.get(f"/api/v1/workspaces/{workspace['id']}/growth?limit=101").status_code == 422
    database.request.side_effect = [[]]
    assert client.get(f"/api/v1/workspaces/{workspace['id']}/growth").status_code == 404


def test_comparison_and_growth_report_accuracy(reports_api):
    client, database, workspace, old = reports_api
    new = {**old, "id": str(uuid4()), "export_date": "2026-02-01"}
    database.detail.side_effect = [old, new]
    database.records.side_effect = [synthetic_records(), synthetic_records()[1:]]
    path = f"/api/v1/workspaces/{workspace['id']}/reports"
    result = client.post(
        path,
        json={
            "category": "lost_followers",
            "format": "json",
            "earlier_id": old["id"],
            "later_id": new["id"],
        },
    )
    assert result.status_code == 200
    assert result.json()["records"] == [{"username": "alpha", "change": "lost_followers"}]
    database.snapshots.side_effect = [
        [
            {**old, "follower_count": 0, "following_count": 0, "mutual_count": 0},
            {**new, "follower_count": 2, "following_count": 4, "mutual_count": 2},
        ],
        [],
    ]
    result = client.post(path, json={"category": "growth", "format": "json"})
    assert result.status_code == 200
    rows = result.json()["records"]
    assert rows[1]["net_follower_growth"] == 2 and rows[1]["growth_percentage"] is None
    assert rows[1]["reciprocity"] == 50


def test_anonymous_reports_rejected():
    with TestClient(app) as client:
        assert client.post(f"/api/v1/workspaces/{uuid4()}/reports", json={}).status_code == 401


def test_combined_change_report_counts_primary_transitions(reports_api):
    client, database, workspace, old = reports_api
    new = {**old, "id": str(uuid4()), "export_date": "2026-02-01"}
    database.detail.side_effect = [old, new]
    database.records.side_effect = [synthetic_records(), synthetic_records()[1:]]
    response = client.post(
        f"/api/v1/workspaces/{workspace['id']}/reports",
        json={
            "category": "relationship_changes",
            "format": "json",
            "earlier_id": old["id"],
            "later_id": new["id"],
        },
    )
    assert response.status_code == 200
    report = response.json()
    assert report["metadata"]["record_count"] == 1
    assert report["records"] == [{"username": "alpha", "change": "lost_followers"}]
    assert report["metadata"]["change_counts"]["lost_followers"] == 1


def test_report_capacity_rejects_before_loading_records(reports_api):
    from app.api.v1.reports import report_slots

    client, database, workspace, snapshot = reports_api
    assert report_slots.acquire(blocking=False)
    assert report_slots.acquire(blocking=False)
    try:
        response = client.post(
            f"/api/v1/workspaces/{workspace['id']}/reports",
            json={
                "snapshot_id": snapshot["id"],
            },
        )
        assert response.status_code == 429 and response.headers["retry-after"] == "1"
        database.records.assert_not_called()
    finally:
        report_slots.release()
        report_slots.release()
