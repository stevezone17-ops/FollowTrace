from datetime import UTC, datetime, timedelta
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch
from uuid import uuid4

import jwt
from cryptography.hazmat.primitives.asymmetric import ec, rsa
from fastapi.testclient import TestClient

from app.api.deps import get_auth_service
from app.core.config import Settings, get_settings
from app.main import app
from app.services.auth import SupabaseAuthService

TEST_SUPABASE_URL = "https://demo-project.supabase.co"
TEST_ISSUER = f"{TEST_SUPABASE_URL}/auth/v1"
TEST_AUDIENCE = "authenticated"


def _generate_rsa_keypair():
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    return private_key, public_key


def _make_settings(**overrides: str) -> Settings:
    defaults = {
        "supabase_url": TEST_SUPABASE_URL,
        "supabase_jwt_secret": "test-hs256-secret-with-at-least-32-chars",
        "supabase_service_role_key": "",
        "supabase_jwt_audience": TEST_AUDIENCE,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _override_auth(settings: Settings):
    app.dependency_overrides[get_settings] = lambda: settings
    app.dependency_overrides[get_auth_service] = lambda: SupabaseAuthService(settings)


def _clear_overrides() -> None:
    app.dependency_overrides.clear()


def test_missing_authorization_header_returns_401() -> None:
    _override_auth(_make_settings())
    try:
        client = TestClient(app)
        res = client.get("/api/v1/auth/me")
        assert res.status_code == 401
        assert res.headers.get("www-authenticate") == "Bearer"
    finally:
        _clear_overrides()


def test_malformed_jwt_returns_401() -> None:
    _override_auth(_make_settings())
    try:
        client = TestClient(app)
        res = client.get(
            "/api/v1/users/me",
            headers={"Authorization": "Bearer not.a.valid.jwt"},
        )
        assert res.status_code == 401
    finally:
        _clear_overrides()


def test_rs256_jwks_verification_succeeds_and_ignores_client_user_id() -> None:
    private_key, public_key = _generate_rsa_keypair()
    user_id = str(uuid4())
    other_user_id = str(uuid4())
    now = datetime.now(UTC)

    token = jwt.encode(
        {
            "sub": user_id,
            "email": "maya@example.com",
            "role": "authenticated",
            "aud": TEST_AUDIENCE,
            "iss": TEST_ISSUER,
            "exp": int((now + timedelta(minutes=15)).timestamp()),
        },
        private_key,
        algorithm="RS256",
        headers={"kid": "test-kid"},
    )

    fake_jwk_client = SimpleNamespace(
        get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=public_key)
    )

    _override_auth(_make_settings())
    try:
        with patch("app.services.auth._get_jwk_client", return_value=fake_jwk_client):
            client = TestClient(app)
            auth_res = client.get(
                "/api/v1/auth/me",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert auth_res.status_code == 200
            assert auth_res.json()["user_id"] == user_id
            assert auth_res.json()["email"] == "maya@example.com"

            # Cross-user isolation: arbitrary query param must never override JWT sub
            user_res = client.get(
                f"/api/v1/users/me?user_id={other_user_id}",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert user_res.status_code == 200
            assert user_res.json()["id"] == user_id
            assert user_res.json()["id"] != other_user_id
    finally:
        _clear_overrides()


def test_expired_token_returns_401() -> None:
    private_key, public_key = _generate_rsa_keypair()
    now = datetime.now(UTC)
    token = jwt.encode(
        {
            "sub": str(uuid4()),
            "aud": TEST_AUDIENCE,
            "iss": TEST_ISSUER,
            "exp": int((now - timedelta(minutes=5)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )
    fake_jwk_client = SimpleNamespace(
        get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=public_key)
    )

    _override_auth(_make_settings())
    try:
        with patch("app.services.auth._get_jwk_client", return_value=fake_jwk_client):
            client = TestClient(app)
            res = client.get(
                "/api/v1/auth/me",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert res.status_code == 401
            assert res.json()["error"]["code"] == "unauthorized"
    finally:
        _clear_overrides()


def test_wrong_issuer_or_audience_returns_401() -> None:
    private_key, public_key = _generate_rsa_keypair()
    now = datetime.now(UTC)
    fake_jwk_client = SimpleNamespace(
        get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=public_key)
    )

    bad_issuer_token = jwt.encode(
        {
            "sub": str(uuid4()),
            "aud": TEST_AUDIENCE,
            "iss": "https://evil.example.com/auth/v1",
            "exp": int((now + timedelta(minutes=10)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )

    bad_aud_token = jwt.encode(
        {
            "sub": str(uuid4()),
            "aud": "anon",
            "iss": TEST_ISSUER,
            "exp": int((now + timedelta(minutes=10)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )

    _override_auth(_make_settings())
    try:
        with patch("app.services.auth._get_jwk_client", return_value=fake_jwk_client):
            client = TestClient(app)
            assert (
                client.get(
                    "/api/v1/auth/me",
                    headers={"Authorization": f"Bearer {bad_issuer_token}"},
                ).status_code
                == 401
            )
            assert (
                client.get(
                    "/api/v1/auth/me",
                    headers={"Authorization": f"Bearer {bad_aud_token}"},
                ).status_code
                == 401
            )
    finally:
        _clear_overrides()


def test_forged_signature_and_alg_none_are_rejected() -> None:
    private_key, _ = _generate_rsa_keypair()
    _, other_public_key = _generate_rsa_keypair()
    now = datetime.now(UTC)

    forged_token = jwt.encode(
        {
            "sub": str(uuid4()),
            "aud": TEST_AUDIENCE,
            "iss": TEST_ISSUER,
            "exp": int((now + timedelta(minutes=10)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )
    fake_jwk_client = SimpleNamespace(
        get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=other_public_key)
    )

    none_token = jwt.encode(
        {
            "sub": str(uuid4()),
            "aud": TEST_AUDIENCE,
            "iss": TEST_ISSUER,
            "exp": int((now + timedelta(minutes=10)).timestamp()),
        },
        None,
        algorithm="none",
    )

    _override_auth(_make_settings())
    try:
        with patch("app.services.auth._get_jwk_client", return_value=fake_jwk_client):
            client = TestClient(app)
            assert (
                client.get(
                    "/api/v1/auth/me",
                    headers={"Authorization": f"Bearer {forged_token}"},
                ).status_code
                == 401
            )
            assert (
                client.get(
                    "/api/v1/auth/me",
                    headers={"Authorization": f"Bearer {none_token}"},
                ).status_code
                == 401
            )
    finally:
        _clear_overrides()


def test_account_deletion_requires_auth_and_uses_verified_user_id() -> None:
    private_key, public_key = _generate_rsa_keypair()
    user_id = str(uuid4())
    now = datetime.now(UTC)
    token = jwt.encode(
        {
            "sub": user_id,
            "aud": TEST_AUDIENCE,
            "iss": TEST_ISSUER,
            "exp": int((now + timedelta(minutes=10)).timestamp()),
        },
        private_key,
        algorithm="RS256",
    )
    fake_jwk_client = SimpleNamespace(
        get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=public_key)
    )

    _override_auth(_make_settings(supabase_service_role_key="service-role-test"))
    try:
        client = TestClient(app)
        assert client.post("/api/v1/users/me/delete").status_code == 401

        with (
            patch("app.services.auth._get_jwk_client", return_value=fake_jwk_client),
            patch(
                "app.services.account_deletion.SupabaseAccountDeletionService.delete_user_account",
                new_callable=AsyncMock,
            ) as mock_delete,
        ):
            denied = client.post(
                "/api/v1/users/me/delete", headers={"Authorization": f"Bearer {token}"}
            )
            assert denied.status_code == 403
            mock_delete.assert_not_awaited()
            claims = jwt.decode(token, public_key, algorithms=["RS256"], audience=TEST_AUDIENCE)
            claims["amr"] = [{"method": "password", "timestamp": int(now.timestamp())}]
            token = jwt.encode(claims, private_key, algorithm="RS256")
            res = client.post(
                "/api/v1/users/me/delete",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert res.status_code == 200
            assert res.json() == {"status": "deleted", "deleted_user_id": user_id}
            mock_delete.assert_awaited_once_with(user_id)
    finally:
        _clear_overrides()


def test_es256_jwks_verification_succeeds() -> None:
    private_key = ec.generate_private_key(ec.SECP256R1())
    public_key = private_key.public_key()
    user_id = str(uuid4())
    now = datetime.now(UTC)

    token = jwt.encode(
        {
            "sub": user_id,
            "email": "es256@example.com",
            "role": "authenticated",
            "aud": TEST_AUDIENCE,
            "iss": TEST_ISSUER,
            "exp": int((now + timedelta(minutes=10)).timestamp()),
        },
        private_key,
        algorithm="ES256",
        headers={"kid": "ec-kid"},
    )
    fake_jwk_client = SimpleNamespace(
        get_signing_key_from_jwt=lambda _t: SimpleNamespace(key=public_key)
    )

    _override_auth(_make_settings())
    try:
        with patch("app.services.auth._get_jwk_client", return_value=fake_jwk_client):
            client = TestClient(app)
            res = client.get(
                "/api/v1/auth/me",
                headers={"Authorization": f"Bearer {token}"},
            )
            assert res.status_code == 200
            assert res.json()["user_id"] == user_id
            assert res.json()["email"] == "es256@example.com"
    finally:
        _clear_overrides()
