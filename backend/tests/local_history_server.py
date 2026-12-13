"""Loopback-only integration rig. Uses synthetic HS256 identities and isolated PostgreSQL."""
import os

import httpx

os.environ["SUPABASE_URL"] = "http://127.0.0.1:18082"
os.environ["SUPABASE_JWT_SECRET"] = "synthetic-phase4-local-test-secret-123456789"
os.environ["SUPABASE_PUBLISHABLE_KEY"] = "synthetic-public-key"
os.environ["APP_ENV"] = "test"
os.environ["RATE_LIMITS_ENABLED"] = "true"

from fastapi import Request, Response  # noqa: E402

from app.main import create_app  # noqa: E402

app = create_app()


@app.api_route("/rest/v1/{path:path}", methods=["GET", "POST", "DELETE"])
async def rest_proxy(path: str, request: Request):
    async with httpx.AsyncClient(timeout=30) as client:
        result = await client.request(
            request.method, "http://127.0.0.1:18081/" + path,
            params=request.query_params, content=await request.body(),
            headers={key: value for key, value in request.headers.items()
                     if key.lower() in ("authorization", "content-type", "prefer")},
        )
    return Response(content=result.content, status_code=result.status_code,
                    media_type=result.headers.get("content-type", "application/json"))
