from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse

from app.core.config import Settings, get_settings
from app.schemas.system import ApiStatusResponse, HealthResponse
from app.services.readiness import dependencies_ready

health_router = APIRouter(tags=["Health"])
v1_status_router = APIRouter(tags=["Status"])


@health_router.get("/health", response_model=HealthResponse)
async def get_health() -> HealthResponse:
    """Service liveness probe."""
    return HealthResponse(status="ok")


@health_router.get("/ready", response_model=HealthResponse)
async def get_readiness(settings: Annotated[Settings, Depends(get_settings)]):
    ready = await dependencies_ready(settings)
    return JSONResponse(
        {"status": "ready" if ready else "unavailable"},
        status_code=200 if ready else 503,
        headers={"Cache-Control": "no-store"},
    )


@v1_status_router.get("/status", response_model=ApiStatusResponse)
async def get_api_status(
    settings: Annotated[Settings, Depends(get_settings)],
) -> ApiStatusResponse:
    """Return API version, environment, and current phase capabilities."""
    return ApiStatusResponse(
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.app_env,
        status="operational",
        timestamp=datetime.now(UTC).isoformat(),
        phase="phase-5-development",
        capabilities={
            "auth": True,
            "export_upload": True,
            "snapshot_diff": True,
            "analytics": True,
            "data_deletion": True,
            "workspaces": True,
            "reports": True,
        },
    )
