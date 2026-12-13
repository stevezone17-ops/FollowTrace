from datetime import date
from threading import BoundedSemaphore
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from pydantic import BaseModel, ConfigDict, Field
from starlette.concurrency import run_in_threadpool

from app.api.rate_limits import rate_limit
from app.api.v1.snapshots import Store
from app.api.v1.workspaces import owned_workspace
from app.core.exceptions import AppError
from app.services.history import compare
from app.services.reports import relationship_rows, serialize_report

router = APIRouter(prefix="/workspaces", tags=["Analytics and reports"])
Category = Literal["followers", "following", "mutual", "not_following_back", "followers_only"]
Order = Literal["asc", "desc"]
Search = Annotated[str, Query(max_length=30, pattern=r"^[a-zA-Z0-9._]*$")]
CHANGES = (
    "new_followers",
    "lost_followers",
    "retained_followers",
    "new_following",
    "no_longer_followed",
    "newly_mutual",
    "no_longer_mutual",
    "new_non_mutual",
    "resolved_non_mutual",
    "new_followers_only",
    "resolved_followers_only",
)
report_slots = BoundedSemaphore(2)


def report_capacity():
    if not report_slots.acquire(blocking=False):
        raise AppError(
            "Report generation is busy. Try again shortly.",
            "report_busy",
            429,
            headers={"Retry-After": "1"},
        )
    try:
        yield
    finally:
        report_slots.release()


async def scoped_snapshot(database, workspace_id, snapshot_id):
    await owned_workspace(database, workspace_id)
    snapshot = await database.detail(snapshot_id)
    if snapshot["dataset_id"] != str(workspace_id):
        raise AppError("Snapshot not found in this workspace.", "snapshot_not_found", 404)
    return snapshot


@router.get(
    "/{workspace_id}/snapshots/{snapshot_id}/relationships",
    dependencies=[Depends(rate_limit("history"))],
)
async def relationships(
    workspace_id: UUID,
    snapshot_id: UUID,
    response: Response,
    database: Store,
    category: Category = "followers",
    search: Search = "",
    order: Order = "asc",
    since: Annotated[int | None, Query(ge=0, le=253402300799)] = None,
    until: Annotated[int | None, Query(ge=0, le=253402300799)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 25,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    if since is not None and until is not None and since > until:
        raise AppError("Timestamp range is reversed.", "invalid_range", 422)
    snapshot = await scoped_snapshot(database, workspace_id, snapshot_id)
    page = await database.request(
        "POST",
        "rpc/instagram_relationship_page",
        body={
            "p_snapshot": str(snapshot_id),
            "p_category": category,
            "p_search": search,
            "p_order": order,
            "p_since": since,
            "p_until": until,
            "p_limit": limit,
            "p_offset": offset,
        },
    )
    response.headers["Cache-Control"] = "no-store"
    return {"snapshot": snapshot, **page}


@router.get("/{workspace_id}/growth", dependencies=[Depends(rate_limit("history"))])
async def growth_page(
    workspace_id: UUID,
    response: Response,
    database: Store,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    await owned_workspace(database, workspace_id)
    response.headers["Cache-Control"] = "no-store"
    return await database.request(
        "POST",
        "rpc/instagram_growth_page",
        body={
            "p_workspace": str(workspace_id),
            "p_limit": limit,
            "p_offset": offset,
        },
    )


class ReportInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    format: Literal["csv", "json"] = "csv"
    category: str = Field(default="followers", max_length=40)
    snapshot_id: UUID | None = None
    earlier_id: UUID | None = None
    later_id: UUID | None = None
    search: str = Field(default="", max_length=30, pattern=r"^[a-zA-Z0-9._]*$")
    order: Order = "asc"
    since: int | None = Field(default=None, ge=0, le=253402300799)
    until: int | None = Field(default=None, ge=0, le=253402300799)


async def summary_rows(database, workspace_id):
    rows = []
    while True:
        batch = await database.snapshots(100, len(rows), workspace_id)
        if not batch:
            return rows
        rows.extend(batch)
        if len(rows) > 10000:
            raise AppError("Select a smaller report interval.", "report_limit", 422)


@router.post(
    "/{workspace_id}/reports",
    dependencies=[Depends(rate_limit("reports")), Depends(report_capacity)],
)
async def report(workspace_id: UUID, payload: ReportInput, database: Store):
    workspace = await owned_workspace(database, workspace_id)
    if payload.since is not None and payload.until is not None and payload.since > payload.until:
        raise AppError("Timestamp range is reversed.", "invalid_range", 422)
    metadata = {
        "account_handle": workspace["handle"],
        "category": payload.category,
        "snapshot_date": None,
        "from_date": None,
        "to_date": None,
        "parser_version": None,
        "warnings": [],
        "search": payload.search,
        "order": payload.order,
        "since": payload.since,
        "until": payload.until,
    }
    if payload.category in ("snapshot_summaries", "growth"):
        if payload.snapshot_id or payload.earlier_id or payload.later_id:
            raise AppError(
                "Summary reports use workspace history, not snapshot selection.",
                "invalid_filters",
                422,
            )
        if payload.search or payload.since is not None or payload.until is not None:
            raise AppError(
                "Relationship filters do not apply to summary reports.", "invalid_filters", 422
            )
        snapshots = await summary_rows(database, workspace_id)
        rows = []
        previous = None
        for item in snapshots:
            row = {
                key: item[key]
                for key in (
                    "id",
                    "export_date",
                    "follower_count",
                    "following_count",
                    "mutual_count",
                    "parser_version",
                    "warnings",
                )
            }
            row["reciprocity"] = (
                round(100 * item["mutual_count"] / item["following_count"], 2)
                if item["following_count"]
                else 0
            )
            if payload.category == "growth":
                comparable = previous and previous["export_date"] < item["export_date"]
                row["net_follower_growth"] = (
                    item["follower_count"] - previous["follower_count"] if comparable else None
                )
                baseline = previous["follower_count"] if comparable else 0
                row["growth_percentage"] = (
                    round(100 * row["net_follower_growth"] / baseline, 2) if baseline else None
                )
            rows.append(row)
            previous = item
        if payload.order == "desc":
            rows.reverse()
        if snapshots:
            metadata.update(
                from_date=snapshots[0]["export_date"], to_date=snapshots[-1]["export_date"]
            )
    elif payload.category in CHANGES or payload.category == "relationship_changes":
        if payload.snapshot_id:
            raise AppError(
                "Comparison reports require earlier and later selections.", "invalid_filters", 422
            )
        if payload.earlier_id is None or payload.later_id is None:
            raise AppError("Select two comparison snapshots.", "invalid_comparison", 422)
        if payload.since is not None or payload.until is not None:
            raise AppError("Exact change timestamps are unknown.", "invalid_filters", 422)
        old = await scoped_snapshot(database, workspace_id, payload.earlier_id)
        new = await scoped_snapshot(database, workspace_id, payload.later_id)
        result = await run_in_threadpool(
            compare, old, new, await database.records(old["id"]), await database.records(new["id"])
        )
        kinds = (
            ("new_followers", "lost_followers", "new_following", "no_longer_followed")
            if payload.category == "relationship_changes"
            else (payload.category,)
        )
        rows = sorted(
            (
                {"username": name, "change": kind}
                for kind in kinds
                for name in result["changes"][kind]
                if payload.search.lower() in name
            ),
            key=lambda row: (row["username"], row["change"]),
            reverse=payload.order == "desc",
        )
        metadata.update(
            from_date=result["from_date"],
            to_date=result["to_date"],
            warnings=result["warnings"],
            parser_version=[old["parser_version"], new["parser_version"]],
            change_counts=result["counts"],
        )
    elif payload.category in (
        "followers",
        "following",
        "mutual",
        "not_following_back",
        "followers_only",
    ):
        if payload.earlier_id or payload.later_id:
            raise AppError(
                "Snapshot reports do not accept comparison selections.", "invalid_filters", 422
            )
        if payload.snapshot_id is None:
            raise AppError("Select a snapshot.", "invalid_snapshot", 422)
        snapshot = await scoped_snapshot(database, workspace_id, payload.snapshot_id)
        rows = await run_in_threadpool(
            relationship_rows,
            await database.records(payload.snapshot_id),
            payload.category,
            payload.search,
            payload.order,
            payload.since,
            payload.until,
        )
        metadata.update(
            snapshot_date=snapshot["export_date"],
            warnings=snapshot["warnings"],
            parser_version=snapshot["parser_version"],
        )
    else:
        raise AppError("Unknown report category.", "invalid_category", 422)
    content, media_type = await run_in_threadpool(serialize_report, metadata, rows, payload.format)
    if len(content) > 50 * 1024 * 1024:
        raise AppError("Report exceeds the download limit.", "report_limit", 422)
    interval = (
        metadata["snapshot_date"]
        or "_".join(str(value) for value in (metadata["from_date"], metadata["to_date"]) if value)
        or date.today().isoformat()
    )
    filename = f"followtrace_{payload.category}_{interval}.{payload.format}"
    return Response(
        content,
        media_type=media_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )
