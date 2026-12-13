from typing import Annotated

from fastapi import Depends, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.schemas.auth import AuthenticatedUser
from app.services.auth import SupabaseAuthService
from app.services.snapshot_store import SnapshotStore

bearer_scheme = HTTPBearer(auto_error=False)


def get_auth_service(
    settings: Annotated[Settings, Depends(get_settings)],
) -> SupabaseAuthService:
    """Provide configured Supabase JWT verification service."""
    return SupabaseAuthService(settings)


async def get_access_token(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> str:
    """Extract Bearer token from Authorization header."""
    if (
        credentials is None
        or credentials.scheme.lower() != "bearer"
        or not credentials.credentials
    ):
        raise AppError(
            message="Missing or invalid Authorization header.",
            code="unauthorized",
            status_code=status.HTTP_401_UNAUTHORIZED,
            headers={"WWW-Authenticate": "Bearer"},
        )
    return credentials.credentials


async def get_current_user(
    token: Annotated[str, Depends(get_access_token)],
    auth_service: Annotated[SupabaseAuthService, Depends(get_auth_service)],
) -> AuthenticatedUser:
    """Verify JWT and return the authenticated user claims."""
    return auth_service.verify_token_claims(token)


def get_snapshot_store(
    token: Annotated[str, Depends(get_access_token)],
    user: Annotated[AuthenticatedUser, Depends(get_current_user)],
):
    return SnapshotStore(token, user.user_id)
