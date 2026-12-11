import hashlib
import json

from app.core.exceptions import AppError


def snapshot_records(analysis):
    records = []
    for account in analysis["accounts"]:
        for direction, categories in (
            ("follower", ("Mutual", "Followers not followed back")),
            ("following", ("Mutual", "Not following back")),
        ):
            if account["category"] in categories:
                records.append(
                    {
                        "username": account["username"].lower(),
                        "direction": direction,
                        "relationship_timestamp": account.get(direction + "_timestamp"),
                    }
                )
    records.sort(key=lambda row: (row["direction"], row["username"]))
    digest = hashlib.sha256(json.dumps(records, sort_keys=True).encode()).hexdigest()
    warnings = ["Export completeness and account identity are user-confirmed."]
    if analysis["invalid"]:
        warnings.append("Invalid records were excluded. Comparisons may be incomplete.")
    return records, digest, warnings


def compare(old, new, old_records, new_records):
    if old["dataset_id"] != new["dataset_id"] or old["id"] == new["id"]:
        raise AppError(
            "Choose different snapshots from the same account.", "invalid_comparison", 422
        )
    if old["export_date"] >= new["export_date"]:
        raise AppError(
            "Choose snapshots with different dates in chronological order.",
            "invalid_comparison",
            422,
        )

    def group(records, direction):
        return {row["username"] for row in records if row["direction"] == direction}

    before, after = group(old_records, "follower"), group(new_records, "follower")
    following_before = group(old_records, "following")
    following_after = group(new_records, "following")
    mutual_before, mutual_after = before & following_before, after & following_after
    changes = {
        "new_followers": after - before,
        "lost_followers": before - after,
        "retained_followers": before & after,
        "new_following": following_after - following_before,
        "no_longer_followed": following_before - following_after,
        "newly_mutual": mutual_after - mutual_before,
        "no_longer_mutual": mutual_before - mutual_after,
        "new_non_mutual": (following_after - after) - (following_before - before),
        "resolved_non_mutual": (following_before - before) - (following_after - after),
        "new_followers_only": (after - following_after) - (before - following_before),
        "resolved_followers_only": (before - following_before) - (after - following_after),
    }
    delta = len(after) - len(before)
    old_reciprocity = 100 * len(mutual_before) / len(following_before) if following_before else 0
    new_reciprocity = 100 * len(mutual_after) / len(following_after) if following_after else 0
    return {
        "earlier_id": old["id"],
        "later_id": new["id"],
        "from_date": old["export_date"],
        "to_date": new["export_date"],
        "net_follower_growth": delta,
        "net_following_growth": len(following_after) - len(following_before),
        "follower_growth_percentage": round(100 * delta / len(before), 2) if before else None,
        "retention_percentage": round(100 * len(before & after) / len(before), 2)
        if before
        else None,
        "reciprocity_change": round(new_reciprocity - old_reciprocity, 2),
        "total_relationship_changes": sum(
            len(changes[key])
            for key in ("new_followers", "lost_followers", "new_following", "no_longer_followed")
        ),
        "counts": {key: len(value) for key, value in changes.items()},
        "changes": {key: sorted(value) for key, value in changes.items()},
        "warnings": sorted(
            set(
                old["warnings"]
                + new["warnings"]
                + [
                    "Lost followers are absent in the later export. "
                    "Exact unfollow events are unknown."
                ]
            )
        ),
    }
