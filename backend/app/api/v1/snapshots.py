from asyncio import gather
from datetime import date
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Query, Request, Response

from app.api.deps import get_snapshot_store as store
from app.api.rate_limits import rate_limit
from app.api.v1.exports import process_export
from app.core.exceptions import AppError
from app.schemas.history import Comparison, Snapshot, SnapshotDetail
from app.services.history import compare, snapshot_records
from app.services.snapshot_store import SnapshotStore

router = APIRouter(prefix="/snapshots", tags=["Snapshot history"])


Store = Annotated[SnapshotStore, Depends(store)]


@router.post("", response_model=Snapshot, dependencies=[Depends(rate_limit("exports"))])
async def create(
    request: Request,
    response: Response,
    database: Store,
    x_instagram_account: Annotated[str, Header(pattern=r"^[a-z0-9._]{1,30}$")],
    x_export_date: Annotated[date, Header()],
    x_instagram_workspace: Annotated[UUID | None, Header()] = None,
):
    if x_export_date > date.today() or x_export_date < date(2010, 1, 1):
        raise AppError("Confirm a valid export date.", "invalid_date", 422)
    if x_instagram_workspace:
        from app.api.v1.workspaces import owned_workspace

        await owned_workspace(database, x_instagram_workspace)
    analysis = await process_export(request, response)
    records, fingerprint, warnings = snapshot_records(analysis)
    snapshot_id = await database.request(
        "POST",
        "rpc/save_instagram_workspace_snapshot"
        if x_instagram_workspace
        else "rpc/save_instagram_snapshot",
        body={
            **(
                {"p_workspace": str(x_instagram_workspace)}
                if x_instagram_workspace
                else {"p_handle": x_instagram_account}
            ),
            "p_date": x_export_date.isoformat(),
            "p_fingerprint": fingerprint,
            "p_records": records,
            "p_warnings": warnings,
        },
    )
    return await database.detail(snapshot_id)


@router.get("", response_model=list[Snapshot], dependencies=[Depends(rate_limit("history"))])
async def listing(
    response: Response,
    database: Store,
    limit: int = Query(50, ge=1, le=100),
    offset: int = Query(0, ge=0),
    workspace: UUID | None = None,
):
    response.headers["Cache-Control"] = "no-store"
    if workspace:
        from app.api.v1.workspaces import owned_workspace

        await owned_workspace(database, workspace)
    return await database.snapshots(limit, offset, workspace)


@router.get("/compare", response_model=Comparison, dependencies=[Depends(rate_limit("history"))])
async def comparison(
    response: Response,
    database: Store,
    earlier: UUID,
    later: UUID,
    category: str = "lost_followers",
    search: str = "",
    limit: int = Query(25, ge=1, le=100),
    offset: int = Query(0, ge=0),
):
    response.headers["Cache-Control"] = "no-store"
    old, new = await gather(database.detail(earlier), database.detail(later))
    if old["export_date"] > new["export_date"]:
        old, new = new, old
    old_records, new_records = await gather(
        database.records(old["id"]), database.records(new["id"])
    )
    result = compare(old, new, old_records, new_records)
    if category not in result["changes"]:
        raise AppError("Unknown change category.", "invalid_category", 422)
    rows = [name for name in result.pop("changes")[category] if search.lower() in name]
    return {
        **result,
        "category": category,
        "total": len(rows),
        "records": rows[offset : offset + limit],
    }


@router.get("/growth", dependencies=[Depends(rate_limit("history"))])
async def growth(
    response: Response, database: Store, account: str = Query(pattern=r"^[a-z0-9._]{1,30}$")
):
    response.headers["Cache-Control"] = "no-store"
    rows = await database.request(
        "GET",
        "instagram_snapshots",
        {
            "owner_id": "eq." + database.owner,
            "select": "*,instagram_datasets!inner(handle)",
            "instagram_datasets.handle": "eq." + account,
            "order": "export_date.asc,id.asc",
            "limit": 101,
        },
    )
    if len(rows) > 100:
        raise AppError(
            "Growth charts support up to 100 snapshots per account.",
            "history_chart_limit",
            422,
        )
    points = []
    previous = None
    previous_records = None
    for row in rows:
        current_records = await database.records(row["id"])
        change = None
        if previous and previous["export_date"] < row["export_date"]:
            change = compare(previous, row, previous_records, current_records)
        points.append(
            {
                **Snapshot.model_validate(row).model_dump(mode="json"),
                "new_followers": change["counts"]["new_followers"] if change else None,
                "lost_followers": change["counts"]["lost_followers"] if change else None,
            }
        )
        previous, previous_records = row, current_records
    return points


@router.get(
    "/{snapshot_id}", response_model=SnapshotDetail, dependencies=[Depends(rate_limit("history"))]
)
async def detail(
    snapshot_id: UUID,
    response: Response,
    database: Store,
    limit: int = Query(25, ge=1, le=100),
    offset: int = Query(0, ge=0),
    direction: str | None = Query(None, pattern="^(follower|following)$"),
    search: str = Query("", max_length=30, pattern=r"^[a-zA-Z0-9._]*$"),
):
    response.headers["Cache-Control"] = "no-store"
    item = await database.detail(snapshot_id)
    filters = {}
    if direction:
        filters["direction"] = "eq." + direction
    if search:
        filters["username"] = "ilike.*" + search.lower() + "*"
    records = await database.request(
        "GET",
        "instagram_relationships",
        {
            "snapshot_id": "eq." + str(snapshot_id),
            "owner_id": "eq." + database.owner,
            "select": "username,direction,relationship_timestamp",
            "order": "direction.asc,username.asc",
            "limit": limit,
            "offset": offset,
            **filters,
        },
    )
    return {"snapshot": item, "records": records}


@router.delete("/{snapshot_id}", dependencies=[Depends(rate_limit("destructive"))])
async def delete(snapshot_id: UUID, database: Store):
    await database.detail(snapshot_id)
    deleted = await database.request(
        "POST",
        "rpc/delete_instagram_snapshot",
        body={"p_snapshot": str(snapshot_id)},
    )
    if not deleted:
        raise AppError("Snapshot not found.", "snapshot_not_found", 404)
    return {"status": "deleted"}
