from functools import lru_cache
from uuid import UUID

import jwt
from fastapi import status
from jwt import PyJWKClient

from app.core.config import Settings
from app.core.exceptions import AppError
from app.schemas.auth import AuthenticatedUser
from app.services.interfaces import AuthServiceInterface

ASYMMETRIC_ALGORITHMS = ("ES256", "RS256")
SYMMETRIC_ALGORITHMS = ("HS256",)


@lru_cache(maxsize=4)
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url, cache_keys=True, lifespan=300)


class SupabaseAuthService(AuthServiceInterface):
    """Verifies Supabase-issued JWTs via JWKS or configured HS256 secret."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    def _unauthorized(self, message: str) -> AppError:
        return AppError(
            message=message,
            code="unauthorized",
            status_code=status.HTTP_401_UNAUTHORIZED,
            headers={"WWW-Authenticate": "Bearer"},
        )

    def verify_token_claims(self, token: str) -> AuthenticatedUser:
        """Validate JWT signature, issuer, audience, expiration, algorithm, and sub."""
        if not token or not token.strip():
            raise self._unauthorized("Authentication token is required.")

        if not self._settings.is_supabase_configured:
            raise AppError(
                message="Supabase authentication is not configured on the server.",
                code="auth_not_configured",
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        try:
            header = jwt.get_unverified_header(token)
        except jwt.PyJWTError as exc:
            raise self._unauthorized("Malformed authentication token.") from exc

        alg = header.get("alg")
        if not isinstance(alg, str):
            raise self._unauthorized("Missing signing algorithm in token header.")

        issuer = self._settings.supabase_issuer
        audience = self._settings.supabase_jwt_audience

        try:
            if alg in ASYMMETRIC_ALGORITHMS:
                jwk_client = _get_jwk_client(self._settings.supabase_jwks_url)
                signing_key = jwk_client.get_signing_key_from_jwt(token)
                payload = jwt.decode(
                    token,
                    signing_key.key,
                    algorithms=list(ASYMMETRIC_ALGORITHMS),
                    audience=audience,
                    issuer=issuer,
                    options={"require": ["exp", "sub", "iss", "aud"]},
                )
            elif alg in SYMMETRIC_ALGORITHMS and self._settings.supabase_jwt_secret:
                payload = jwt.decode(
                    token,
                    self._settings.supabase_jwt_secret,
                    algorithms=list(SYMMETRIC_ALGORITHMS),
                    audience=audience,
                    issuer=issuer,
                    options={"require": ["exp", "sub", "iss", "aud"]},
                )
            else:
                raise self._unauthorized("Unsupported token signing algorithm.")
        except AppError:
            raise
        except jwt.ExpiredSignatureError as exc:
            raise self._unauthorized("Authentication token has expired.") from exc
        except jwt.InvalidIssuerError as exc:
            raise self._unauthorized("Invalid token issuer.") from exc
        except jwt.InvalidAudienceError as exc:
            raise self._unauthorized("Invalid token audience.") from exc
        except jwt.PyJWTError as exc:
            raise self._unauthorized("Invalid authentication token.") from exc

        sub = payload.get("sub")
        if not isinstance(sub, str) or not sub.strip():
            raise self._unauthorized("Token is missing a valid subject identifier.")

        try:
            UUID(sub)
        except ValueError as exc:
            raise self._unauthorized("Token subject identifier is invalid.") from exc

        email = payload.get("email")
        role = payload.get("role") or "authenticated"
        aal = payload.get("aal")
        session_id = payload.get("session_id")
        methods = payload.get("amr")
        password_times = [
            method["timestamp"]
            for method in (methods if isinstance(methods, list) else [])
            if isinstance(method, dict)
            and method.get("method") == "password"
            and type(method.get("timestamp")) is int
        ]

        return AuthenticatedUser(
            user_id=sub,
            password_authenticated_at=max(password_times, default=None),
            email=email if isinstance(email, str) else None,
            role=role if isinstance(role, str) else "authenticated",
            aal=aal if isinstance(aal, str) else None,
            session_id=session_id if isinstance(session_id, str) else None,
        )

    async def verify_access_token(self, token: str) -> str:
        """Validate bearer token and return authenticated user ID."""
        user = self.verify_token_claims(token)
        return user.user_id
