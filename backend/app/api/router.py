from fastapi import APIRouter

from app.api.v1.status import health_router, v1_status_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(v1_status_router, prefix="/api/v1")
