import json
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import pytest
from fastapi.testclient import TestClient

from app.api.deps import get_current_user, get_snapshot_store
from app.core.exceptions import AppError
from app.main import app
from app.services.instagram import analyze, decode
from app.services.instagram_archive import archive_files

FIXTURES = Path(__file__).parent / "fixtures" / "instagram"


def packed(files):
    buf = BytesIO()
    with ZipFile(buf, "w") as archive:
        for name, data in files:
            archive.writestr(name, data)
    return buf.getvalue()


def test_nested_archive():
    files = [
        ("connections/followers_and_following/" + p.name, p.read_bytes())
        for p in FIXTURES.glob("*.json")
    ]
    files.append(
        ("connections/followers_and_following/followers_2.json", '[{"title":"SAMPLE_MUTUAL"},{}]')
    )
    result = analyze(archive_files(packed(files), 10000))
    assert (result["followers"], result["following"], result["mutual"]) == (2, 2, 1)
    assert (result["duplicates"], result["invalid"], result["valid"]) == (1, 1, 5)
    assert result["reciprocity"] == 50
    assert result["mutual_percentage"] == 33.33


def test_limits_and_empty():
    for files, limit in [
        ([("../bad", "x")], 100),
        ([("large", "012345")], 4),
        ([(str(i), "") for i in range(513)], 100),
    ]:
        with pytest.raises(AppError):
            list(archive_files(packed(files), limit))
    with pytest.raises(AppError):
        analyze([("following.json", [])])
    with pytest.raises(AppError):
        analyze([("followers_1.json", {"unknown": []})])
    with pytest.raises(AppError):
        decode(b"x")
    assert analyze([("following.json", []), ("followers_1.json", [])])["reciprocity"] == 0


def test_authenticated_endpoint(monkeypatch):
    client = TestClient(app)
    path = "/api/v1/exports/process"
    assert client.post(path).status_code == 401
    monkeypatch.setitem(app.dependency_overrides, get_current_user, lambda: object())
    monkeypatch.setitem(app.dependency_overrides, get_snapshot_store, lambda: object())
    docs = [{"name": p.name, "content": p.read_text()} for p in FIXTURES.glob("*.json")]
    assert client.post(path, json=docs).json()["mutual"] == 1
    assert (
        client.post(
            path, content=json.dumps(docs), headers={"Content-Type": "application/zip"}
        ).status_code
        == 422
    )
    monkeypatch.setenv("EXPORT_BYTES_LIMIT", "10")
    from app.core.config import get_settings

    get_settings.cache_clear()
    try:
        assert client.post(path, json=docs).status_code == 413
    finally:
        get_settings.cache_clear()


@pytest.mark.parametrize(
    "files",
    [
        [("followers_2.json", []), ("following.json", [])],
        [("following.json", []), ("following.json", [])],
        [("followers.csv", []), ("following.json", [])],
    ],
)
def test_rejects_incomplete_or_ambiguous_file_sets(files):
    with pytest.raises(AppError):
        analyze(files)


def test_duplicate_metadata_is_stable_and_preserves_both_directions():
    followers = [{"string_list_data": [{"value": "SAMPLE", "timestamp": 20}]}, {"title": "sample"}]
    following = {
        "relationships_following": [
            {"string_list_data": [{"href": "https://www.instagram.com/_u/sample", "timestamp": 10}]}
        ]
    }
    result = analyze([("following.json", following), ("followers_1.json", followers)])
    reversed_result = analyze(
        [("followers_1.json", followers[::-1]), ("following.json", following)]
    )
    assert result == reversed_result
    row = result["accounts"][0]
    assert row["follower_timestamp"] == 20
    assert row["following_timestamp"] == 10
    assert result["duplicates"] == 1


def test_compression_ratio_limit():
    from zipfile import ZIP_DEFLATED

    buffer = BytesIO()
    with ZipFile(buffer, "w", compression=ZIP_DEFLATED) as archive:
        archive.writestr("following.json", " " * 8192)
    with pytest.raises(AppError):
        list(archive_files(buffer.getvalue(), 10000))
