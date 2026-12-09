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
