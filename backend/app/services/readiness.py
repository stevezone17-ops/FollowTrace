import asyncio
import time

import httpx

from app.core.tls import TLS_CONTEXT

_cache = {}
_lock = asyncio.Lock()


async def dependencies_ready(settings):
    if not settings.is_supabase_configured or not settings.supabase_publishable_key:
        return False
    key = (settings.supabase_url, settings.supabase_publishable_key)
    cached = _cache.get(key)
    if cached and time.monotonic() - cached[0] < 15:
        return cached[1]
    # Do not queue unlimited outbound probes when another check is running.
    if _lock.locked():
        return cached[1] if cached else False
    async with _lock:
        try:
            async with httpx.AsyncClient(timeout=5, verify=TLS_CONTEXT) as client:
                responses = await asyncio.gather(
                    *(
                        client.get(
                            settings.supabase_url.rstrip("/") + path,
                            headers={"apikey": settings.supabase_publishable_key},
                        )
                        for path in ("/auth/v1/health", "/rest/v1/")
                    )
                )
            ready = all(response.status_code == 200 for response in responses)
        except httpx.HTTPError:
            ready = False
        _cache.clear()
        _cache[key] = (time.monotonic(), ready)
        return ready
