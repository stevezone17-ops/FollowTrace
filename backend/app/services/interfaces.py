from abc import ABC, abstractmethod
from dataclasses import dataclass
from datetime import datetime
from typing import BinaryIO


@dataclass(frozen=True)
class ParsedExportData:
    """Normalized records extracted from an official Instagram export."""

    followers: list[str]
    following: list[str]
    exported_at: datetime | None = None


class AuthServiceInterface(ABC):
    """Contract for future Supabase/JWT user authentication verification."""

    @abstractmethod
    async def verify_access_token(self, token: str) -> str:
        """Validate bearer token and return authenticated user ID."""


class ProfileServiceInterface(ABC):
    """Contract for future Instagram profile label management."""

    @abstractmethod
    async def list_profiles(self, user_id: str) -> list[dict]:
        """List Instagram profiles managed by a user."""


class ExportParserInterface(ABC):
    """Contract for future Instagram ZIP and JSON export parsing."""

    @abstractmethod
    async def parse_export(self, file_stream: BinaryIO, filename: str) -> ParsedExportData:
        """Parse an uploaded Instagram ZIP/JSON export safely."""


class SnapshotServiceInterface(ABC):
    """Contract for future follower snapshot persistence."""

    @abstractmethod
    async def save_snapshot(self, profile_id: str, data: ParsedExportData) -> str:
        """Persist a parsed follower/following snapshot and return its ID."""


class UnfollowerDetectionInterface(ABC):
    """Contract for future snapshot comparison and unfollower detection."""

    @abstractmethod
    async def compare_snapshots(
        self, baseline_snapshot_id: str, target_snapshot_id: str
    ) -> dict:
        """Compute possible unfollowers and new followers between two snapshots."""


class AnalyticsServiceInterface(ABC):
    """Contract for future follower growth and relationship analytics."""

    @abstractmethod
    async def get_profile_summary(self, profile_id: str) -> dict:
        """Return aggregated metrics and growth series for a profile."""


class DataDeletionInterface(ABC):
    """Contract for future user-controlled snapshot and account deletion."""

    @abstractmethod
    async def delete_profile_data(self, user_id: str, profile_id: str) -> None:
        """Permanently delete snapshots and metadata for a user's profile."""
