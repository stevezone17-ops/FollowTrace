from threading import BoundedSemaphore

from fastapi import APIRouter, Depends, Request, Response
from starlette.concurrency import run_in_threadpool

from app.api.deps import get_current_user
from app.api.rate_limits import rate_limit
from app.core.config import get_settings
from app.core.exceptions import AppError
from app.services.instagram import analyze, decode, reject
from app.services.instagram_archive import archive_files

router = APIRouter(
    prefix="/exports",
    tags=["Exports"],
    dependencies=[Depends(get_current_user), Depends(rate_limit("exports"))],
)
processing_slots = BoundedSemaphore(2)


def process(raw, media, limit):
    if media == "application/zip":
        return analyze(archive_files(raw, limit))
    documents = decode(raw)
    if not isinstance(documents, list) or len(documents) > 128:
        reject("Submit a list of relationship files.")
    return analyze(json_files(documents))


def json_files(documents):
    for document in documents:
        if (
            not isinstance(document, dict)
            or not isinstance(document.get("name"), str)
            or not isinstance(document.get("content"), str)
        ):
            reject("Invalid relationship file.")
        yield document["name"], decode(document["content"])


@router.post("/process")
async def process_export(request: Request, response: Response):
    media = request.headers.get("content-type", "").partition(";")[0].lower()
    if media not in ("application/json", "application/zip"):
        raise AppError("Choose a JSON export or a ZIP archive.", "invalid_media", 415)
    limit = get_settings().export_bytes_limit
    if not processing_slots.acquire(blocking=False):
        raise AppError("Processing capacity is busy. Try again shortly.", "export_busy", 429)
    try:
        return await read_and_process(request, response, media, limit)
    finally:
        processing_slots.release()


async def read_and_process(request, response, media, limit):
    raw = bytearray()
    async for chunk in request.stream():
        if len(raw) + len(chunk) > limit:
            raise AppError("Export exceeds the upload limit.", "export_too_large", 413)
        raw.extend(chunk)
    response.headers["Cache-Control"] = "no-store"
    return await run_in_threadpool(process, raw, media, limit)
