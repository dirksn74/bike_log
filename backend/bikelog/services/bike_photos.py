"""Bike photos (DECISIONS 156): one current photo per bike, shown on garage cards and the bike page.

The file is stored in <data dir>/attachments/bikes/ so full exports, imports and kept copies carry it.
bike.photo holds its path relative to attachments/. Replacing or removing a photo only changes bike.photo:
the old file stays in attachments/ (nothing is deleted), so a photo removed by mistake is still in the folder
and in the next export. The screens shrink a photo before upload; the server only checks type and size.
"""
from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy.orm import Session

from bikelog.i18n import tr
from bikelog.models import Bike
from bikelog.paths import DataPaths
from bikelog.services.errors import DomainError
from bikelog.services.inventory import get_bike

MAX_BYTES = 15 * 1024 * 1024
SUBDIR = "bikes"
MEDIA_TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}


def image_kind(data: bytes) -> str | None:
    """jpg/png/webp from the file's first bytes (never from the name), else None."""
    if data[:3] == b"\xff\xd8\xff":
        return "jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def set_photo(session: Session, paths: DataPaths, bike_id: int, data: bytes) -> Bike:
    bike = get_bike(session, bike_id)
    if not data:
        raise DomainError(tr("The photo file is empty"))
    if len(data) > MAX_BYTES:
        raise DomainError(tr("The photo is too large (at most 15 MB)"))
    kind = image_kind(data)
    if kind is None:
        raise DomainError(tr("Use a JPEG, PNG or WebP photo"))
    folder = paths.attachments / SUBDIR
    folder.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S-%f")
    name = f"{bike.uuid}-{stamp}.{kind}"
    tmp = folder / (name + ".part")
    tmp.write_bytes(data)
    tmp.replace(folder / name)
    bike.photo = f"{SUBDIR}/{name}"
    session.flush()
    return bike


def clear_photo(session: Session, bike_id: int) -> Bike:
    bike = get_bike(session, bike_id)
    bike.photo = None
    session.flush()
    return bike


def photo_file(paths: DataPaths, bike: Bike) -> Path | None:
    """The photo's file, only if it is really inside attachments/bikes/ and exists."""
    if not bike.photo:
        return None
    root = (paths.attachments / SUBDIR).resolve()
    f = (paths.attachments / bike.photo).resolve()
    if f.parent != root or not f.is_file():
        return None
    return f


def media_type(f: Path) -> str:
    return MEDIA_TYPES.get(f.suffix.lstrip(".").lower(), "application/octet-stream")
