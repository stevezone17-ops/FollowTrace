import json
import re
import stat
import zlib
from io import BytesIO
from pathlib import PurePosixPath
from zipfile import ZIP_DEFLATED, ZIP_STORED, BadZipFile, ZipFile

from app.core.exceptions import AppError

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


def archive_files(raw, limit):
    if not raw.startswith(b"PK\x03\x04"):
        reject("Choose a valid ZIP archive.")
    try:
        with ZipFile(BytesIO(raw)) as archive:
            items = archive.infolist()
            if len(items) > 512 or sum(i.file_size for i in items) > limit:
                reject("Archive exceeds the entry or expanded size limit.")
            for item in items:
                path = PurePosixPath(item.filename)
                if (
                    path.is_absolute()
                    or ".." in path.parts
                    or "\\" in item.filename
                    or ":" in item.filename
                    or item.flag_bits & 1
                    or stat.S_ISLNK(item.external_attr >> 16)
                    or item.compress_type not in (ZIP_STORED, ZIP_DEFLATED)
                    or item.file_size > 200 * max(1, item.compress_size)
                ):
                    reject("Archive contains an unsafe or unsupported entry.")
                if dataset(path.name) and not item.is_dir():
                    with archive.open(item) as part:
                        yield path.name, decode(part.read(item.file_size + 1))
    except (BadZipFile, EOFError, OSError, ValueError, RuntimeError, zlib.error):
        reject("Invalid or unsupported ZIP archive.")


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
    f, g = groups.values()
    mutual = len(f.keys() & g.keys())
    rows = []
    for key in sorted(f.keys() | g.keys()):
        category = (
            "Mutual"
            if key in f and key in g
            else ("Not following back" if key in g else "Followers not followed back")
        )
        user, stamp = f.get(key) or g[key]
        if stamp is None and key in g:
            stamp = g[key][1]
        rows.append(
            {
                "username": user,
                "category": category,
                "timestamp": stamp,
                "follower_timestamp": f[key][1] if key in f else None,
                "following_timestamp": g[key][1] if key in g else None,
                "url": f"https://www.instagram.com/{key}/",
            }
        )
    return {
        "followers": len(f),
        "following": len(g),
        "mutual": mutual,
        "not_following_back": len(g) - mutual,
        "followers_only": len(f) - mutual,
        "reciprocity": round(100 * mutual / len(g), 2) if g else 0,
        "mutual_percentage": round(100 * mutual / len(rows), 2) if rows else 0,
        "valid": valid,
        "invalid": invalid,
        "duplicates": duplicates,
        "accounts": rows,
    }
