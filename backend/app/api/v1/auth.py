from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.deps import get_current_user
from app.schemas.auth import AuthenticatedUser

auth_router = APIRouter(prefix="/auth", tags=["Authentication"])


@auth_router.get("/me", response_model=AuthenticatedUser)
async def read_auth_me(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
) -> AuthenticatedUser:
    """Return verified identity claims for the currently authenticated token."""
    return current_user
