import httpx

from app.core.config import get_settings
from app.core.exceptions import AppError
from app.core.tls import TLS_CONTEXT


class SnapshotStore:
    def __init__(self, token, owner):
        self.token = token
        self.owner = owner
        self.settings = get_settings()

    async def request(self, method, path, params=None, body=None):
        if not self.settings.supabase_publishable_key:
            raise AppError(
                "Configure the snapshot database publishable key.", "history_unconfigured", 503
            )
        try:
            async with httpx.AsyncClient(timeout=60, verify=TLS_CONTEXT) as client:
                response = await client.request(
                    method,
                    self.settings.supabase_url.rstrip("/") + "/rest/v1/" + path,
                    params=params,
                    json=body,
                    headers={
                        "apikey": self.settings.supabase_publishable_key,
                        "Authorization": "Bearer " + self.token,
                        "Prefer": "return=representation",
                    },
                )
        except httpx.HTTPError:
            raise AppError(
                "Snapshot database is unreachable.", "history_unavailable", 503
            ) from None
        if response.status_code == 409:
            raise AppError("This snapshot is already saved.", "duplicate_snapshot", 409)
        if response.status_code >= 400:
            raise AppError(
                "Snapshot storage is unavailable. Check database migrations and permissions.",
                "history_unavailable",
                503,
            )
        return response.json() if response.content else None

    async def snapshots(self, limit=50, offset=0, workspace=None):
        return await self.request(
            "GET",
            "instagram_snapshots",
            {
                "owner_id": "eq." + self.owner,
                "select": "*,instagram_datasets(handle)",
                "order": "export_date.asc,id.asc",
                "limit": limit,
                "offset": offset,
                **({"dataset_id": "eq." + str(workspace)} if workspace else {}),
            },
        )

    async def detail(self, snapshot_id):
        rows = await self.request(
            "GET",
            "instagram_snapshots",
            {
                "id": "eq." + str(snapshot_id),
                "owner_id": "eq." + self.owner,
                "select": "*,instagram_datasets(handle)",
            },
        )
        if not rows:
            raise AppError("Snapshot not found.", "snapshot_not_found", 404)
        return rows[0]

    async def records(self, snapshot_id):
        # PostgREST installations commonly cap one response at 1000 rows.
        rows = []
        while True:
            batch = await self.request(
                "GET",
                "instagram_relationships",
                {
                    "snapshot_id": "eq." + str(snapshot_id),
                    "owner_id": "eq." + self.owner,
                    "select": "username,direction,relationship_timestamp",
                    "order": "direction.asc,username.asc",
                    "limit": 1000,
                    "offset": len(rows),
                },
            )
            if not batch:
                return rows
            rows.extend(batch)
            if len(rows) > 100000:
                raise AppError("Snapshot exceeds the record limit.", "invalid_snapshot", 422)
