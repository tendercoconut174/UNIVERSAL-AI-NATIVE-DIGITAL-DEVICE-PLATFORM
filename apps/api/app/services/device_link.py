"""Binding digital twins to real devices.

Flow:
1. The owner asks for a pairing link for an instance (``create_pairing``). A
   random token is generated and only its hash is stored.
2. The real device (e.g. a phone browser on the /connect page) calls
   ``hello`` with the token and what it knows about itself.
3. The device then calls ``sync`` about once a second: it reports sensor
   state and events, acknowledges commands it ran, and receives new commands.

Commands sent to the twin are validated by the runtime, applied optimistically
to the twin, and queued here for the device.
"""

from __future__ import annotations

import copy
import hashlib
import json
import secrets
from datetime import timedelta
from typing import Any

from fastapi import HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from udp_runtime import VirtualDevice

from .. import clock
from ..models import DeviceBinding, DeviceCommand, DeviceInstance, InstanceEvent

ONLINE_WINDOW = timedelta(seconds=10)
COMMAND_TTL = timedelta(minutes=5)
MAX_INFO_BYTES = 4096
DEVICE_EVENT_TYPES = {"shake_detected", "face_down", "face_up", "page_hidden", "page_visible", "permission_denied"}
ACK_STATUSES = {"done", "failed", "unsupported"}


def _hash(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def supports_binding(manifest: dict[str, Any]) -> bool:
    return str(manifest.get("behaviour_model", {}).get("engine", "")).startswith("bridge:")


def binding_kind(manifest: dict[str, Any]) -> str:
    return str(manifest.get("behaviour_model", {}).get("engine", "")).split(":", 1)[-1]


def is_online(binding: DeviceBinding | None) -> bool:
    return bool(binding and binding.last_seen_at and clock.now() - binding.last_seen_at <= ONLINE_WINDOW)


def binding_view(binding: DeviceBinding | None) -> dict[str, Any] | None:
    if binding is None:
        return None
    return {
        "kind": binding.kind,
        "paired": binding.paired_at is not None,
        "online": is_online(binding),
        "paired_at": binding.paired_at,
        "last_seen_at": binding.last_seen_at,
        "info": binding.info or {},
    }


def create_pairing(db: Session, inst: DeviceInstance) -> str:
    """Create (or replace) the pairing for an instance. Old links stop working."""
    if not supports_binding(inst.revision.manifest):
        raise HTTPException(409, "This device type cannot be linked to a physical device yet")
    token = secrets.token_urlsafe(24)
    now = clock.now()
    if inst.binding is None:
        inst.binding = DeviceBinding(
            instance_id=inst.id, kind=binding_kind(inst.revision.manifest), token_hash=_hash(token), info={}, created_at=now
        )
    else:
        inst.binding.token_hash = _hash(token)
        inst.binding.paired_at = None
        inst.binding.last_seen_at = None
        inst.binding.created_at = now
    db.flush()
    return token


def unpair(db: Session, inst: DeviceInstance) -> None:
    if inst.binding is not None:
        db.delete(inst.binding)
        inst.binding = None
    inst.execution_mode = "simulation"
    if "online" in inst.state:
        inst.state = {**inst.state, "online": False}
    db.add(InstanceEvent(instance_id=inst.id, type="device_unpaired", payload={}, created_at=clock.now()))
    db.flush()


def resolve(db: Session, authorization: str | None) -> tuple[DeviceBinding, DeviceInstance]:
    if not authorization or not authorization.startswith("Device "):
        raise HTTPException(401, "Missing device token")
    token = authorization[len("Device ") :].strip()
    binding = db.scalar(select(DeviceBinding).where(DeviceBinding.token_hash == _hash(token)))
    if binding is None:
        raise HTTPException(401, "This pairing link is no longer valid. Create a new one from the twin's page.")
    inst = db.scalar(select(DeviceInstance).where(DeviceInstance.id == binding.instance_id).with_for_update())
    if inst is None:  # pragma: no cover - cascade keeps this consistent
        raise HTTPException(401, "Device no longer exists")
    if inst.status != "active":
        raise HTTPException(409, "This twin is archived. Unarchive it to reconnect.")
    return binding, inst


def _clean_info(info: dict[str, Any]) -> dict[str, Any]:
    flat = {str(k)[:60]: v for k, v in info.items() if isinstance(v, (str, int, float, bool, list)) or v is None}
    text = json.dumps(flat, default=str)
    if len(text.encode()) > MAX_INFO_BYTES:
        raise HTTPException(413, "Device info too large")
    return json.loads(text)


def hello(db: Session, binding: DeviceBinding, inst: DeviceInstance, info: dict[str, Any]) -> None:
    now = clock.now()
    was_online = is_online(binding)
    binding.info = _clean_info(info)
    binding.paired_at = binding.paired_at or now
    binding.last_seen_at = now
    inst.execution_mode = "live"
    inst.last_simulated_at = now
    inst.state = {**inst.state, "online": True}
    if not was_online:
        db.add(InstanceEvent(instance_id=inst.id, type="device_connected", payload={"device": binding.info.get("model") or binding.kind}, created_at=now))
    db.flush()


def sync(
    db: Session,
    binding: DeviceBinding,
    inst: DeviceInstance,
    state: dict[str, Any],
    events: list[dict[str, Any]],
    acks: list[dict[str, Any]],
) -> dict[str, Any]:
    now = clock.now()
    if not is_online(binding):
        db.add(InstanceEvent(instance_id=inst.id, type="device_connected", payload={"device": binding.info.get("model") or binding.kind}, created_at=now))
    binding.last_seen_at = now
    inst.execution_mode = "live"
    inst.last_simulated_at = now

    device = VirtualDevice(inst.revision.manifest, state=copy.deepcopy(inst.state), config=copy.deepcopy(inst.config), mode="live")
    reported = {k: v for k, v in state.items() if k not in ("message", "screen_color", "last_command")}
    reported["online"] = True
    rejected = device.apply_telemetry(reported)
    inst.state = device.state

    for e in events[:10]:
        if e.get("type") in DEVICE_EVENT_TYPES:
            payload = e.get("payload") if isinstance(e.get("payload"), dict) else {}
            db.add(InstanceEvent(instance_id=inst.id, type=e["type"], payload=_clean_info(payload), created_at=now))

    for a in acks[:50]:
        status = a.get("status")
        if status not in ACK_STATUSES or not isinstance(a.get("id"), int):
            continue
        result = a.get("result") if isinstance(a.get("result"), dict) else {}
        db.execute(
            update(DeviceCommand)
            .where(DeviceCommand.id == a["id"], DeviceCommand.instance_id == inst.id, DeviceCommand.status == "delivered")
            .values(status=status, result=_clean_info(result), completed_at=now)
        )

    queued = db.scalars(
        select(DeviceCommand)
        .where(DeviceCommand.instance_id == inst.id, DeviceCommand.status == "queued")
        .order_by(DeviceCommand.id)
        .with_for_update()
    ).all()
    out = []
    for c in queued:
        if now - c.created_at > COMMAND_TTL:
            c.status = "expired"
            c.completed_at = now
            continue
        c.status = "delivered"
        c.delivered_at = now
        out.append({"id": c.id, "command": c.command, "params": c.params})
    db.flush()
    return {
        "commands": out,
        "rejected": rejected,
        "name": inst.name,
        "screen_color": inst.state.get("screen_color"),
        "message": inst.state.get("message"),
    }


def enqueue(db: Session, inst: DeviceInstance, command: str, params: dict[str, Any]) -> str:
    db.add(DeviceCommand(instance_id=inst.id, command=command, params=params, status="queued", created_at=clock.now()))
    db.flush()
    return "queued" if is_online(inst.binding) else "waiting_for_device"


def refresh_online(inst: DeviceInstance) -> None:
    """Keep the twin's 'online' flag truthful when the device stops syncing."""
    if supports_binding(inst.revision.manifest) and inst.state.get("online") and not is_online(inst.binding):
        inst.state = {**inst.state, "online": False}
