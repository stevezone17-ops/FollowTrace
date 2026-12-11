from fastapi import APIRouter

from app.api.v1.auth import auth_router
from app.api.v1.exports import router as exports_router
from app.api.v1.reports import router as reports_router
from app.api.v1.snapshots import router as snapshots_router
from app.api.v1.status import health_router, v1_status_router
from app.api.v1.users import users_router
from app.api.v1.workspaces import router as workspaces_router

api_router = APIRouter()
api_router.include_router(reports_router, prefix="/api/v1")
api_router.include_router(workspaces_router, prefix="/api/v1")
api_router.include_router(snapshots_router, prefix="/api/v1")
api_router.include_router(exports_router, prefix="/api/v1")
api_router.include_router(health_router)
api_router.include_router(v1_status_router, prefix="/api/v1")
api_router.include_router(auth_router, prefix="/api/v1")
api_router.include_router(users_router, prefix="/api/v1")
