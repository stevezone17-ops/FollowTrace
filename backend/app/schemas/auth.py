from pydantic import BaseModel


class AuthenticatedUser(BaseModel):
    """Verified user identity extracted from a cryptographically validated JWT."""

    user_id: str
    email: str | None = None
    role: str = "authenticated"
    aal: str | None = None
    session_id: str | None = None
