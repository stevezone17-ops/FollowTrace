from typing import Annotated

from fastapi import APIRouter, Depends, status
from pydantic import BaseModel

from app.api.deps import get_current_user
from app.core.config import Settings, get_settings
from app.schemas.auth import AuthenticatedUser
from app.services.account_deletion import SupabaseAccountDeletionService

users_router = APIRouter(prefix="/users", tags=["Users"])


class UserAccountSummary(BaseModel):
    """Authenticated user account response derived strictly from verified JWT."""

    id: str
    email: str | None = None
    role: str
    aal: str | None = None


class AccountDeletionResponse(BaseModel):
    status: str
    deleted_user_id: str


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


@users_router.post(
    "/me/delete",
    response_model=AccountDeletionResponse,
    status_code=status.HTTP_200_OK,
)
async def delete_current_user_account(
    current_user: Annotated[AuthenticatedUser, Depends(get_current_user)],
    settings: Annotated[Settings, Depends(get_settings)],
) -> AccountDeletionResponse:
    """Delete the currently authenticated user account via trusted server-side admin API."""
    service = SupabaseAccountDeletionService(settings)
    await service.delete_user_account(current_user.user_id)
    return AccountDeletionResponse(
        status="deleted",
        deleted_user_id=current_user.user_id,
    )
