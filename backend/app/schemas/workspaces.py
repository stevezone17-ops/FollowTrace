from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class WorkspaceInput(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    handle: str = Field(pattern=r"^[a-z0-9._]{1,30}$")
    display_name: str = Field(default="", max_length=80)


class Workspace(BaseModel):
    id: UUID
    handle: str
    display_name: str
    created_at: datetime
    last_accessed_at: datetime | None
    explicit_workspace: bool


class DeletionConfirmation(BaseModel):
    model_config = ConfigDict(extra="forbid")

    confirmation: str = Field(min_length=1, max_length=80)
