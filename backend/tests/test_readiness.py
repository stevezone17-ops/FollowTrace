from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.core.config import Settings, get_settings
from app.main import app
from app.services import readiness


def test_readiness_checks_dependencies_caches_and_does_not_expose_configuration():
    settings = Settings(
        supabase_url="https://synthetic.supabase.co", supabase_publishable_key="synthetic"
    )
    app.dependency_overrides[get_settings] = lambda: settings
    readiness._cache.clear()
    mock = AsyncMock()
    mock.get.return_value = SimpleNamespace(status_code=200)
    try:
        with patch.object(readiness.httpx, "AsyncClient") as factory:
            factory.return_value.__aenter__.return_value = mock
            with TestClient(app) as client:
                response = client.get("/ready")
                assert response.status_code == 200 and response.json() == {"status": "ready"}
                assert response.headers["cache-control"] == "no-store"
                assert client.get("/ready").status_code == 200
                assert mock.get.await_count == 2
                readiness._cache.clear()
                mock.get.return_value = SimpleNamespace(status_code=503)
                assert client.get("/ready").status_code == 503
    finally:
        app.dependency_overrides.clear()
        readiness._cache.clear()


def test_readiness_rejects_missing_configuration_without_network():
    app.dependency_overrides[get_settings] = lambda: Settings(
        supabase_url="", supabase_publishable_key=""
    )
    try:
        with TestClient(app) as client:
            assert client.get("/ready").status_code == 503
            assert client.get("/health").status_code == 200
    finally:
        app.dependency_overrides.clear()
