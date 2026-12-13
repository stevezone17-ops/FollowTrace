from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from app.api.deps import get_snapshot_store
from app.core.config import Settings, get_settings
from app.main import app


def test_production_requires_secure_configuration():
    values = dict(
        app_env="production",
        debug=False,
        rate_limits_enabled=True,
        supabase_url="https://synthetic.supabase.co",
        supabase_publishable_key="synthetic",
        cors_origins=["https://synthetic.example"],
    )
    assert Settings(**values).rate_limits_enabled
    for override in (
        {"debug": True},
        {"rate_limits_enabled": False},
        {"supabase_url": "http://synthetic.test"},
        {"cors_origins": ["*"]},
        {"cors_origins": ["http://localhost:3000"]},
        {"cors_origins": ["https://synthetic.example/path"]},
    ):
        with pytest.raises(ValidationError):
            Settings(**{**values, **override})


def test_shared_limit_rejects_expensive_work_and_fails_closed():
    database = AsyncMock()
    database.owner = str(uuid4())
    app.dependency_overrides[get_snapshot_store] = lambda: database
    app.dependency_overrides[get_settings] = lambda: Settings(rate_limits_enabled=True)
    try:
        with TestClient(app) as client:
            database.request.return_value = {"allowed": False, "retry_after": 17}
            response = client.post(f"/api/v1/workspaces/{uuid4()}/reports", json={})
            assert response.status_code == 429
            assert response.headers["retry-after"] == "17"
            database.records.assert_not_called()
            database.request.assert_awaited_once()
            assert database.request.call_args.kwargs["body"] == {"p_bucket": "reports"}
            database.request.return_value = {"unrecognized": True}
            assert client.get("/api/v1/snapshots").status_code == 503
            database.snapshots.assert_not_called()
            database.request.return_value = {"allowed": True}
            database.snapshots.return_value = []
            assert client.get("/api/v1/snapshots").status_code == 200
    finally:
        app.dependency_overrides.clear()


def test_security_headers_private_errors_and_cors():
    with TestClient(app) as client:
        response = client.get("/api/v1/workspaces")
        assert response.status_code == 401
        assert response.headers["cache-control"] == "no-store"
        assert response.headers["x-content-type-options"] == "nosniff"
        assert response.headers["x-frame-options"] == "DENY"
        assert response.headers["referrer-policy"] == "no-referrer"
        response = client.options(
            "/api/v1/workspaces",
            headers={
                "Origin": "https://untrusted.example",
                "Access-Control-Request-Method": "POST",
            },
        )
        assert "access-control-allow-origin" not in response.headers
