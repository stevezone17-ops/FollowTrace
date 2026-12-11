import httpx
from fastapi import status

from app.core.config import Settings
from app.core.exceptions import AppError
from app.core.tls import TLS_CONTEXT


class SupabaseAccountDeletionService:
    """Performs trusted server-side user deletion via Supabase Admin API."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    async def delete_user_account(self, user_id: str) -> None:
        """Delete the authenticated user from Supabase Auth using server-side credentials."""
        service_key = self._settings.supabase_service_role_key.strip()
        if not self._settings.is_supabase_configured or not service_key:
            raise AppError(
                message="Account deletion is not configured on the server.",
                code="deletion_not_configured",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        base_url = self._settings.supabase_url.strip().rstrip("/")
        admin_url = f"{base_url}/auth/v1/admin/users/{user_id}"

        async with httpx.AsyncClient(timeout=10.0, verify=TLS_CONTEXT) as client:
            response = await client.delete(
                admin_url,
                headers={
                    "apikey": service_key,
                    "Authorization": f"Bearer {service_key}",
                },
            )

        if response.status_code not in (200, 204):
            raise AppError(
                message="Failed to delete account from authentication provider.",
                code="account_deletion_failed",
                status_code=status.HTTP_502_BAD_GATEWAY,
            )
