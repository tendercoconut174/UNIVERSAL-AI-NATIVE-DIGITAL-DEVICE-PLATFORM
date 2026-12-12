"""Digital device instances and the cloud host for the portable runtime.

Every operation loads one instance row (locked), builds a ``VirtualDevice``
from *that instance's* pinned blueprint revision, state and config, and writes
back only that row. There is no shared mutable state between instances.
"""

from __future__ import annotations

import copy
from typing import Any

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from udp_runtime import DeviceEvent, VirtualDevice

from .. import clock
from ..models import Blueprint, BlueprintRevision, DeviceInstance, InstanceEvent, InstanceVersion, User, Workspace

MAX_EVENTS_PER_TICK = 50


def _device(inst: DeviceInstance) -> VirtualDevice:
    return VirtualDevice(
        inst.revision.manifest,
        state=copy.deepcopy(inst.state),
        config=copy.deepcopy(inst.config),
        mode=inst.execution_mode,  # type: ignore[arg-type]
    )


def allowed_config_keys(manifest: dict[str, Any]) -> set[str]:
    return set(manifest.get("simulation_profile", {}).get("parameters", {})) | set(
        manifest.get("behaviour_model", {}).get("parameters", {})
    )


def validate_config(manifest: dict[str, Any], config: dict[str, Any]) -> dict[str, Any]:
    allowed = allowed_config_keys(manifest)
    unknown = set(config) - allowed
    if unknown:
        raise HTTPException(422, {"message": f"Unknown config keys {sorted(unknown)}", "allowed": sorted(allowed)})
    for k, v in config.items():
        if not isinstance(v, (int, float, str, bool)) or v is None:
            raise HTTPException(422, {"message": f"Config value for '{k}' must be a number, string or boolean"})
    return dict(config)


def _record_events(db: Session, inst: DeviceInstance, events: list[DeviceEvent | dict[str, Any]]) -> None:
    ts = clock.now()
    for e in events[-MAX_EVENTS_PER_TICK:]:
        d = e.to_dict() if isinstance(e, DeviceEvent) else e
        db.add(InstanceEvent(instance_id=inst.id, type=d["type"], payload=d.get("payload", {}), created_at=ts))


def _snapshot(db: Session, inst: DeviceInstance, reason: str, user: User | None) -> InstanceVersion:
    snap = InstanceVersion(
        instance_id=inst.id,
        version=inst.version,
        name=inst.name,
        config=copy.deepcopy(inst.config),
        state=copy.deepcopy(inst.state),
        extensions=copy.deepcopy(inst.extensions),
        reason=reason,
        created_by=user.id if user else None,
    )
    db.add(snap)
    return snap


def _bump(db: Session, inst: DeviceInstance, reason: str, user: User | None) -> None:
    inst.version += 1
    inst.updated_at = clock.now()
    _snapshot(db, inst, reason, user)


def create_instance(
    db: Session,
    workspace: Workspace,
    user: User | None,
    bp: Blueprint,
    rev: BlueprintRevision,
    name: str,
    config: dict[str, Any] | None = None,
    state: dict[str, Any] | None = None,
    reason: str = "Created from blueprint",
    forked_from: DeviceInstance | None = None,
    copied_from: DeviceInstance | None = None,
    appearance: dict[str, Any] | None = None,
) -> DeviceInstance:
    config = validate_config(rev.manifest, config or {})
    now = clock.now()
    inst = DeviceInstance(
        workspace_id=workspace.id,
        blueprint_id=bp.id,
        blueprint_revision_id=rev.id,
        name=name,
        status="active",
        execution_mode="simulation",
        config=config,
        state={},
        extensions=copy.deepcopy(forked_from.extensions) if forked_from else [],
        version=1,
        last_simulated_at=now,
        updated_at=now,
        forked_from_id=forked_from.id if forked_from else None,
        forked_from_version=forked_from.version if forked_from else None,
        copied_from_id=copied_from.id if copied_from else None,
        appearance=copy.deepcopy(appearance),
        created_by=user.id if user else None,
    )
    inst.revision = rev
    if state is None:
        state = VirtualDevice(rev.manifest, config=copy.deepcopy(config)).state
    inst.state = copy.deepcopy(state)
    db.add(inst)
    db.flush()
    _snapshot(db, inst, f"{reason} (blueprint v{rev.version})", user)
    _record_events(db, inst, [{"type": "instance_created", "payload": {"reason": reason, "blueprint_version": rev.version}}])
    db.flush()
    return inst


def get_instance(db: Session, workspace: Workspace, instance_id: str, lock: bool = False) -> DeviceInstance:
    q = select(DeviceInstance).where(DeviceInstance.id == instance_id, DeviceInstance.workspace_id == workspace.id)
    if lock:
        q = q.with_for_update()
    inst = db.scalar(q)
    if inst is None:
        raise HTTPException(404, "Device instance not found")
    return inst


def tick(db: Session, inst: DeviceInstance) -> list[DeviceEvent]:
    """Advance this instance's simulation to 'now' (lazy, on access)."""
    from . import device_link

    device_link.refresh_online(inst)
    now = clock.now()
    elapsed = (now - inst.last_simulated_at).total_seconds()
    inst.last_simulated_at = now
    if inst.status != "active" or elapsed <= 0 or inst.execution_mode == "live":
        return []
    device = _device(inst)
    events = device.advance(elapsed)
    inst.state = device.state
    _record_events(db, inst, events)
    return events


def execute_command(
    db: Session, inst: DeviceInstance, user: User, command: str, params: dict[str, Any]
) -> dict[str, Any]:
    if inst.status != "active":
        raise HTTPException(409, "Instance is archived; unarchive it to send commands")
    tick(db, inst)
    device = _device(inst)
    result = device.execute(command, params)
    if not result.ok:
        _record_events(db, inst, [{"type": "command_rejected", "payload": {"command": command, "params": params, "error": result.error}}])
        db.flush()
        return result.to_dict()
    inst.state = result.state
    _record_events(db, inst, result.events)
    _bump(db, inst, f"Command {command}({', '.join(f'{k}={v}' for k, v in result.params.items())})", user)
    out = result.to_dict()
    from . import device_link

    if device_link.supports_binding(inst.revision.manifest):
        out["delivery"] = device_link.enqueue(db, inst, command, result.params) if inst.binding else "twin_only"
    db.flush()
    return out


def update_instance(
    db: Session, inst: DeviceInstance, user: User, name: str | None, config: dict[str, Any] | None
) -> None:
    changes = []
    if name is not None and name != inst.name:
        inst.name = name
        changes.append(f"renamed to '{name}'")
    if config is not None:
        tick(db, inst)  # settle physics under the old config first
        new_config = validate_config(inst.revision.manifest, config)
        if new_config != inst.config:
            inst.config = new_config
            changes.append("config updated")
    if changes:
        _bump(db, inst, "; ".join(changes).capitalize(), user)
        _record_events(db, inst, [{"type": "instance_updated", "payload": {"changes": changes}}])
    db.flush()


def reset_instance(db: Session, inst: DeviceInstance, user: User) -> None:
    inst.state = _device(inst).reset()
    inst.last_simulated_at = clock.now()
    _bump(db, inst, "Reset to initial state", user)
    _record_events(db, inst, [{"type": "instance_reset", "payload": {}}])
    db.flush()


def restore_instance(db: Session, inst: DeviceInstance, user: User, version: int) -> None:
    snap = db.scalar(
        select(InstanceVersion).where(InstanceVersion.instance_id == inst.id, InstanceVersion.version == version)
    )
    if snap is None:
        raise HTTPException(404, f"Version {version} not found")
    inst.name = snap.name
    inst.config = copy.deepcopy(snap.config)
    inst.state = copy.deepcopy(snap.state)
    inst.extensions = copy.deepcopy(snap.extensions)
    inst.last_simulated_at = clock.now()
    _bump(db, inst, f"Restored version {version}", user)
    _record_events(db, inst, [{"type": "instance_restored", "payload": {"version": version}}])
    db.flush()


def set_status(db: Session, inst: DeviceInstance, user: User, status: str) -> None:
    if inst.status == status:
        return
    if status == "archived":
        tick(db, inst)
    inst.status = status
    inst.last_simulated_at = clock.now()
    _bump(db, inst, "Archived" if status == "archived" else "Unarchived", user)
    db.flush()


def copy_instance(db: Session, inst: DeviceInstance, user: User, name: str | None, fork: bool) -> DeviceInstance:
    """duplicate: same blueprint revision + config, fresh state.
    fork: also carries current state and extensions, and records lineage."""
    tick(db, inst)
    if fork:
        return create_instance(
            db, _ws(db, inst), user, inst.blueprint, inst.revision, name or f"{inst.name} (fork)",
            config=inst.config, state=inst.state, reason=f"Forked from '{inst.name}' v{inst.version}", forked_from=inst,
            appearance=inst.appearance,
        )
    return create_instance(
        db, _ws(db, inst), user, inst.blueprint, inst.revision, name or f"{inst.name} (copy)",
        config=inst.config, reason=f"Duplicated from '{inst.name}'", copied_from=inst, appearance=inst.appearance,
    )


def _ws(db: Session, inst: DeviceInstance) -> Workspace:
    return db.get(Workspace, inst.workspace_id)  # type: ignore[return-value]


def next_instance_number(db: Session, workspace: Workspace, bp: Blueprint) -> int:
    return (
        db.scalar(
            select(func.count()).select_from(DeviceInstance).where(
                DeviceInstance.workspace_id == workspace.id, DeviceInstance.blueprint_id == bp.id
            )
        )
        or 0
    ) + 1


def diff(a: dict[str, Any], b: dict[str, Any]) -> list[dict[str, Any]]:
    keys = sorted(set(a) | set(b))
    return [{"key": k, "a": a.get(k), "b": b.get(k), "equal": a.get(k) == b.get(k)} for k in keys]


def delete_instances(db: Session, workspace: Workspace, ids: list[str]) -> tuple[list[str], list[dict[str, str]]]:
    """Delete many instances of this workspace. Unknown ids are reported, not fatal."""
    found = db.scalars(
        select(DeviceInstance)
        .where(DeviceInstance.workspace_id == workspace.id, DeviceInstance.id.in_(ids))
        .with_for_update()
    ).all()
    found_ids = {i.id for i in found}
    for inst in found:
        db.delete(inst)
    db.flush()
    skipped = [{"id": i, "reason": "not found"} for i in dict.fromkeys(ids) if i not in found_ids]
    return [i.id for i in found], skipped
