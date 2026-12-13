from time import time
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response

from app.api.deps import get_current_user
from app.api.rate_limits import rate_limit
from app.api.v1.snapshots import Store
from app.core.exceptions import AppError
from app.schemas.auth import AuthenticatedUser
from app.schemas.workspaces import DeletionConfirmation, Workspace, WorkspaceInput

router = APIRouter(
    prefix="/workspaces",
    tags=["Instagram workspaces"],
    dependencies=[Depends(rate_limit("workspace"))],
)
FIELDS = "id,handle,display_name,created_at,last_accessed_at,explicit_workspace"


def recent_password(user: Annotated[AuthenticatedUser, Depends(get_current_user)]):
    verified_at = user.password_authenticated_at
    if verified_at is None or not 0 <= time() - verified_at <= 300:
        raise AppError(
            "Confirm your current password before deleting analytics data.",
            "reauthentication_required",
            403,
        )


async def owned_workspace(database, workspace_id):
    rows = await database.request(
        "GET",
        "instagram_datasets",
        {"id": "eq." + str(workspace_id), "owner_id": "eq." + database.owner, "select": FIELDS},
    )
    if not rows:
        raise AppError("Workspace not found.", "workspace_not_found", 404)
    return rows[0]


@router.get("", response_model=list[Workspace])
async def listing(
    response: Response,
    database: Store,
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
):
    response.headers["Cache-Control"] = "no-store"
    return await database.request(
        "GET",
        "instagram_datasets",
        {
            "owner_id": "eq." + database.owner,
            "select": FIELDS,
            "order": "last_accessed_at.desc.nullslast,created_at.desc,id.asc",
            "limit": limit,
            "offset": offset,
        },
    )


async def save_workspace(database, payload, workspace_id=None):
    try:
        identifier = await database.request(
            "POST",
            "rpc/manage_instagram_workspace",
            body={
                "p_handle": payload.handle,
                "p_display_name": payload.display_name,
                "p_workspace": str(workspace_id) if workspace_id else None,
            },
        )
    except AppError as error:
        if error.code == "duplicate_snapshot":
            raise AppError(
                "An account with this handle already exists.", "duplicate_workspace", 409
            ) from None
        raise
    return await owned_workspace(database, identifier)


@router.post("", response_model=Workspace, status_code=201)
async def create(payload: WorkspaceInput, response: Response, database: Store):
    response.headers["Cache-Control"] = "no-store"
    return await save_workspace(database, payload)


@router.get("/{workspace_id}", response_model=Workspace)
async def detail(workspace_id: UUID, response: Response, database: Store):
    response.headers["Cache-Control"] = "no-store"
    return await owned_workspace(database, workspace_id)


@router.get("/{workspace_id}/overview")
async def overview(workspace_id: UUID, response: Response, database: Store):
    await owned_workspace(database, workspace_id)
    response.headers["Cache-Control"] = "no-store"
    rows = await database.request(
        "GET",
        "instagram_snapshots",
        {
            "owner_id": "eq." + database.owner,
            "dataset_id": "eq." + str(workspace_id),
            "select": "id,dataset_id,export_date,uploaded_at,follower_count,following_count,"
            "mutual_count,parser_version,warnings",
            "order": "export_date.desc,uploaded_at.desc,id.desc",
            "limit": 1,
        },
    )
    return rows[0] if rows else None


@router.patch("/{workspace_id}", response_model=Workspace)
async def edit(workspace_id: UUID, payload: WorkspaceInput, response: Response, database: Store):
    response.headers["Cache-Control"] = "no-store"
    await owned_workspace(database, workspace_id)
    return await save_workspace(database, payload, workspace_id)


@router.post("/{workspace_id}/access", response_model=Workspace)
async def access(workspace_id: UUID, response: Response, database: Store):
    response.headers["Cache-Control"] = "no-store"
    await owned_workspace(database, workspace_id)
    if not await database.request(
        "POST", "rpc/access_instagram_workspace", body={"p_workspace": str(workspace_id)}
    ):
        raise AppError("Workspace not found.", "workspace_not_found", 404)
    return await owned_workspace(database, workspace_id)


@router.post(
    "/{workspace_id}/delete",
    dependencies=[Depends(recent_password), Depends(rate_limit("destructive"))],
)
async def delete(workspace_id: UUID, payload: DeletionConfirmation, database: Store):
    workspace = await owned_workspace(database, workspace_id)
    if payload.confirmation != workspace["handle"]:
        raise AppError("Type the account handle to confirm deletion.", "invalid_confirmation", 422)
    deleted = await database.request(
        "POST",
        "rpc/delete_instagram_workspace",
        body={
            "p_workspace": str(workspace_id),
            "p_confirmation": payload.confirmation,
        },
    )
    if not deleted:
        raise AppError("Workspace not found.", "workspace_not_found", 404)
    return {"status": "deleted"}


@router.post(
    "/delete-all/confirm",
    dependencies=[Depends(recent_password), Depends(rate_limit("destructive"))],
)
async def delete_all(payload: DeletionConfirmation, database: Store):
    if payload.confirmation != "DELETE ALL ANALYTICS":
        raise AppError("Type DELETE ALL ANALYTICS to confirm.", "invalid_confirmation", 422)
    count = await database.request(
        "POST", "rpc/delete_instagram_analytics", body={"p_confirmation": payload.confirmation}
    )
    return {"status": "deleted", "workspace_count": count}
