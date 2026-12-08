from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings
from app.schemas.system import ApiStatusResponse, HealthResponse

health_router = APIRouter(tags=["Health"])
v1_status_router = APIRouter(tags=["Status"])


@health_router.get("/health", response_model=HealthResponse)
async def get_health() -> HealthResponse:
    """Service liveness probe."""
    return HealthResponse(status="ok")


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
        phase="phase-3-export-processing",
        capabilities={
            "auth": True,
            "export_upload": True,
            "snapshot_diff": False,
            "analytics": True,
            "data_deletion": True,
        },
    )
