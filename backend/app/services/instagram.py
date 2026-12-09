import json
import re

from app.core.exceptions import AppError
from app.services.relationship_analytics import summarize

NAME = re.compile(r"[A-Za-z0-9._]{1,30}", re.ASCII)
PROFILE = re.compile(r"https?://(?:www\.)?instagram\.com/(?:_u/)?([A-Za-z0-9._]{1,30})/?")
FOLLOWERS = re.compile(r"followers(?:_([1-9][0-9]{0,5}))?\.json")


def reject(message):
    raise AppError(message, "invalid_export", 422)


def decode(data):
    # Bound container allocation as well as bytes before constructing a JSON tree.
    if data.count(b"{" if isinstance(data, (bytes, bytearray)) else "{") > 150_000:
        reject("Too many JSON objects in one export.")
    try:
        return json.loads(data)
    except (ValueError, UnicodeError, RecursionError):
        reject("A relationship file contains invalid JSON.")


def dataset(name):
    if FOLLOWERS.fullmatch(name):
        return "followers"
    if name == "following.json":
        return "following"
    return None


def identity(record):
    if not isinstance(record, dict):
        return None
    entries = record.get("string_list_data", [])
    if not isinstance(entries, list) or len(entries) > 1:
        return None
    entry = entries[0] if entries else {}
    if not isinstance(entry, dict):
        return None
    href = entry.get("href")
    match = PROFILE.fullmatch(href) if isinstance(href, str) else None
    for candidate in (entry.get("value"), record.get("title"), match and match[1]):
        if isinstance(candidate, str) and NAME.fullmatch(candidate.strip()):
            username = candidate.strip()
            stamp = entry.get("timestamp")
            timestamp = stamp if type(stamp) is int and 0 <= stamp <= 253402300799 else None
            return username, timestamp
    return None


def analyze(files):
    groups = {"followers": {}, "following": {}}
    seen = set()
    invalid = duplicates = valid = 0
    for name, records in files:
        kind = dataset(name)
        if not kind or name in seen:
            reject("Unexpected or repeated relationship filename.")
        seen.add(name)
        if isinstance(records, dict):
            records = records.get(f"relationships_{kind}")
        if not isinstance(records, list):
            reject("Unsupported relationship JSON structure.")
        group = groups[kind]
        if len(records) + valid + invalid > 100_000:
            reject("Export exceeds the 100,000 relationship record limit.")
        for record in records:
            account = identity(record)
            if not account:
                invalid += 1
                continue
            valid += 1
            username, timestamp = account
            key = username.lower()
            if key in group:
                duplicates += 1
                old_name, old_time = group[key]
                username = min(username, old_name)
                timestamp = max((t for t in (old_time, timestamp) if t is not None), default=None)
            group[key] = (username, timestamp)
    if "following.json" not in seen or not any(FOLLOWERS.fullmatch(n) for n in seen):
        reject("Include following.json and every followers file from one export.")
    parts = sorted(int(m[1]) for n in seen if (m := FOLLOWERS.fullmatch(n)) and m[1])
    if parts and parts != list(range(1, len(parts) + 1)):
        reject("Numbered follower files must start at 1 and be consecutive.")
    return summarize(groups["followers"], groups["following"], valid, invalid, duplicates)
