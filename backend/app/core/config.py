from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_name: str = "FollowTrace API"
    app_env: str = "development"
    app_version: str = "0.2.0"
    debug: bool = True
    host: str = "0.0.0.0"
    port: int = 8000
    export_bytes_limit: int = Field(default=8 * 1024 * 1024, gt=0, le=64 * 1024 * 1024)
    cors_origins: list[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://127.0.0.1:3000"]
    )
    log_level: str = "INFO"

    # Supabase Authentication
    supabase_url: str = ""
    supabase_publishable_key: str = ""
    supabase_jwt_secret: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_audience: str = "authenticated"

    @property
    def supabase_issuer(self) -> str:
        base = self.supabase_url.strip().rstrip("/")
        return f"{base}/auth/v1" if base else ""

    @property
    def supabase_jwks_url(self) -> str:
        issuer = self.supabase_issuer
        return f"{issuer}/.well-known/jwks.json" if issuer else ""

    @property
    def is_supabase_configured(self) -> bool:
        url = self.supabase_url.strip()
        return bool(
            url
            and "your-project-ref" not in url
            and url.startswith(("https://", "http://"))
        )


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
