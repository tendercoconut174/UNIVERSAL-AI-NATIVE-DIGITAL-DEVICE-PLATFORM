"""A device's look: home screens, apps and wallpaper, plus the images they use.

The look lives in the manifest (``appearance``) of a saved device, and each
instance may carry its own copy that overrides it. Images are stored once as
assets and referenced by id, so copies of a device share them.
"""

from __future__ import annotations

import base64
import binascii
import copy
import re
from typing import Any

from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select
from sqlalchemy.orm import Session

from udp_runtime.manifest import Appearance

from ..models import Asset, DeviceInstance, Workspace
from .blueprints import manifest_errors

MAX_ASSET_BYTES = 2 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}
_DATA_URL = re.compile(r"^data:(image/[a-z]+);base64,(.+)$", re.S)
# Magic numbers, so a file can't claim to be an image it isn't.
_MAGIC = {"image/jpeg": (b"\xff\xd8\xff",), "image/png": (b"\x89PNG\r\n\x1a\n",), "image/webp": (b"RIFF",)}


def effective(inst: DeviceInstance) -> tuple[dict[str, Any] | None, str | None]:
    """The look to show for an instance and where it comes from."""
    if inst.appearance:
        return inst.appearance, "instance"
    m = inst.revision.manifest.get("appearance")
    return (m, "blueprint") if m else (None, None)


def store_asset(db: Session, workspace: Workspace, data_url: str) -> Asset:
    m = _DATA_URL.match(data_url.strip())
    if not m:
        raise HTTPException(422, "Send the image as a base64 data URL")
    ctype = m.group(1)
    if ctype not in ALLOWED_TYPES:
        raise HTTPException(422, f"Image type {ctype} is not supported (use JPEG, PNG or WebP)")
    try:
        raw = base64.b64decode(m.group(2), validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(422, "The image data is not valid base64") from exc
    if len(raw) > MAX_ASSET_BYTES:
        raise HTTPException(413, "Image is larger than 2 MB")
    if not raw.startswith(_MAGIC[ctype]) or (ctype == "image/webp" and raw[8:12] != b"WEBP"):
        raise HTTPException(422, "The file is not a valid image")
    asset = Asset(workspace_id=workspace.id, content_type=ctype, size=len(raw), data=raw)
    db.add(asset)
    db.flush()
    return asset


def get_asset(db: Session, workspace: Workspace, asset_id: str) -> Asset:
    a = db.scalar(select(Asset).where(Asset.id == asset_id, Asset.workspace_id == workspace.id))
    if a is None:
        raise HTTPException(404, "Image not found")
    return a


def check(db: Session, workspace: Workspace, data: Any) -> dict[str, Any]:
    """Validate a look and make sure every image it uses belongs to this workspace."""
    try:
        look = Appearance.model_validate(data).model_dump(mode="json")
    except ValidationError as exc:
        raise HTTPException(422, {"message": "Invalid device look", "errors": manifest_errors(exc)}) from exc
    ids = {p["image"] for p in look["pages"] if p.get("image")}
    if look["wallpaper"]["type"] == "image":
        ids.add(look["wallpaper"]["value"])
    if ids:
        found = set(db.scalars(select(Asset.id).where(Asset.workspace_id == workspace.id, Asset.id.in_(ids))))
        missing = ids - found
        if missing:
            raise HTTPException(422, {"message": "The look uses images that were not uploaded", "missing": sorted(missing)})
    return look


def with_look(manifest: dict[str, Any], look: dict[str, Any] | None) -> dict[str, Any]:
    out = copy.deepcopy(manifest)
    if look:
        out["appearance"] = copy.deepcopy(look)
    else:
        out.pop("appearance", None)
    return out
