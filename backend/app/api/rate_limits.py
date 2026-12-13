from typing import Annotated

from fastapi import Depends

from app.api.deps import get_snapshot_store
from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.services.snapshot_store import SnapshotStore


def rate_limit(bucket: str):
    async def enforce(
        database: Annotated[SnapshotStore, Depends(get_snapshot_store)],
        settings: Annotated[Settings, Depends(get_settings)],
    ):
        if not settings.rate_limits_enabled:
            return
        result = await database.request(
            "POST",
            "rpc/consume_api_rate_limit",
            body={"p_bucket": bucket},
        )
        if not isinstance(result, dict) or type(result.get("allowed")) is not bool:
            raise AppError("Request capacity is unavailable.", "rate_limit_unavailable", 503)
        if not result["allowed"]:
            retry = result.get("retry_after", 60)
            retry = min(60, max(1, retry)) if type(retry) is int else 60
            raise AppError(
                "Too many requests. Try again shortly.",
                "rate_limited",
                429,
                headers={"Retry-After": str(retry)},
            )

    return enforce
