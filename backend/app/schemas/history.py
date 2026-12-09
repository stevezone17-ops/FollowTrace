from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, Field


class DatasetIdentity(BaseModel):
    handle: str


class Snapshot(BaseModel):
    id: UUID
    dataset_id: UUID
    export_date: date
    uploaded_at: datetime
    follower_count: int
    following_count: int
    mutual_count: int
    validation_status: str
    parser_version: str
    warnings: list[str]
    instagram_datasets: DatasetIdentity


class Relationship(BaseModel):
    username: str
    direction: str
    relationship_timestamp: int | None = None


class SnapshotDetail(BaseModel):
    snapshot: Snapshot
    records: list[Relationship]


class Comparison(BaseModel):
    earlier_id: UUID
    later_id: UUID
    from_date: date
    to_date: date
    net_follower_growth: int
    net_following_growth: int
    follower_growth_percentage: float | None
    retention_percentage: float | None
    reciprocity_change: float
    total_relationship_changes: int
    counts: dict[str, int]
    warnings: list[str]
    category: str
    total: int = Field(ge=0)
    records: list[str]
