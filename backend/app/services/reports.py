import csv
import io
import json
import re
from datetime import UTC, datetime

from app.core.exceptions import AppError

CATEGORIES = ("followers", "following", "mutual", "not_following_back", "followers_only")
EXPLANATION = (
    "Changes describe absence or presence between supplied exports, not verified unfollow events. "
    "Deactivation, deletion, username changes and incomplete exports can affect results. "
    "Exact event times and real-time monitoring are unavailable."
)


def relationship_rows(records, category, search="", order="asc", since=None, until=None):
    followers = {
        r["username"]: r.get("relationship_timestamp")
        for r in records
        if r["direction"] == "follower"
    }
    following = {
        r["username"]: r.get("relationship_timestamp")
        for r in records
        if r["direction"] == "following"
    }
    names = {
        "followers": followers.keys(),
        "following": following.keys(),
        "mutual": followers.keys() & following.keys(),
        "not_following_back": following.keys() - followers.keys(),
        "followers_only": followers.keys() - following.keys(),
    }
    if category not in names:
        raise AppError("Unknown relationship category.", "invalid_category", 422)
    rows = []
    for name in sorted(names[category], reverse=order == "desc"):
        timestamp = (
            following.get(name)
            if category in ("following", "not_following_back")
            else followers.get(name)
        )
        if search.lower() not in name:
            continue
        if since is not None and (timestamp is None or timestamp < since):
            continue
        if until is not None and (timestamp is None or timestamp > until):
            continue
        rows.append(
            {
                "username": name,
                "category": category,
                "relationship_timestamp": timestamp,
                "follower_timestamp": followers.get(name),
                "following_timestamp": following.get(name),
            }
        )
    return rows


def csv_cell(value):
    if isinstance(value, (list, dict)):
        value = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    if isinstance(value, str):
        meaningful = re.sub(r"^[\s\ufeff]+", "", value)
        if meaningful.startswith(("=", "+", "-", "@")) or value.startswith(("\t", "\r", "\n")):
            return "'" + value
    return value


def serialize_report(metadata, records, format):
    metadata = {
        **metadata,
        "generated_at": datetime.now(UTC).isoformat(),
        "record_count": len(records),
        "explanation": EXPLANATION,
    }
    if format == "json":
        content = json.dumps({"metadata": metadata, "records": records}, ensure_ascii=False)
        return content.encode("utf-8"), "application/json; charset=utf-8"
    if format != "csv":
        raise AppError("Unsupported report format.", "invalid_format", 422)
    # A typed metadata row preserves report provenance even when no data matches.
    # Consumers count only record_type=data rows as report records.
    columns = list(
        dict.fromkeys(["record_type", *metadata, *(key for row in records for key in row)])
    )
    buffer = io.StringIO(newline="")
    writer = csv.DictWriter(buffer, fieldnames=columns, lineterminator="\r\n")
    writer.writeheader()
    writer.writerow(
        {key: csv_cell(value) for key, value in {"record_type": "metadata", **metadata}.items()}
    )
    for record in records:
        writer.writerow(
            {key: csv_cell(value) for key, value in {**record, "record_type": "data"}.items()}
        )
    return buffer.getvalue().encode("utf-8-sig"), "text/csv; charset=utf-8"
