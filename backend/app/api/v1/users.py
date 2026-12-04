from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.deps import get_current_user
from app.schemas.auth import AuthenticatedUser

users_router = APIRouter(prefix="/users", tags=["Users"])


class UserAccountSummary(BaseModel):
    """Authenticated user account response derived strictly from verified JWT."""

    id: str
    email: str | None = None
    role: str
    aal: str | None = None


@users_router.get("/me", response_model=UserAccountSummary)
async def read_current_user_profile(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
) -> UserAccountSummary:
    """Return the authenticated user's account summary."""
    return UserAccountSummary(
        id=current_user.user_id,
        email=current_user.email,
        role=current_user.role,
        aal=current_user.aal,
    )
