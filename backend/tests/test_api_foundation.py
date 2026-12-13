from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.main import app

client = TestClient(app)


def test_health_endpoint_returns_ok() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_v1_status_endpoint_returns_phase_metadata() -> None:
    settings = get_settings()
    response = client.get("/api/v1/status")
    assert response.status_code == 200
    payload = response.json()
    assert payload["service"] == settings.app_name
    assert payload["version"] == settings.app_version
    assert payload["status"] == "operational"
    assert payload["phase"] == "phase-5-development"
    assert "timestamp" in payload
    assert payload["capabilities"] == {
        "auth": True,
        "export_upload": True,
        "snapshot_diff": True,
        "analytics": True,
        "data_deletion": True,
        "workspaces": True,
        "reports": True,
    }


def test_openapi_schema_is_available() -> None:
    response = client.get("/openapi.json")
    assert response.status_code == 200
    schema = response.json()
    assert "/health" in schema["paths"]
    assert "/api/v1/status" in schema["paths"]


def test_cors_headers_allow_configured_origin() -> None:
    response = client.options(
        "/api/v1/status",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"
