import stat
import zlib
from io import BytesIO
from pathlib import PurePosixPath
from zipfile import ZIP_DEFLATED, ZIP_STORED, BadZipFile, ZipFile

from app.services.instagram import dataset, decode, reject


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
