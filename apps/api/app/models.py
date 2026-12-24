"""Database models.

Relationship at the heart of the platform::

    Blueprint 1──* BlueprintRevision (immutable, versioned manifest)
                        1──* DeviceInstance (own state, config, extensions, history)
                                 1──* InstanceVersion (snapshots, restorable)
                                 1──* InstanceEvent (commands + runtime events)
"""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import JSON, DateTime, ForeignKey, Integer, LargeBinary, String, Text, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .db import Base

JsonType = JSON().with_variant(JSONB(), "postgresql")


def new_id() -> str:
    return str(uuid.uuid4())


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class User(TimestampMixin, Base):
    __tablename__ = "users"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    email: Mapped[str] = mapped_column(String(320), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(200))
    password_hash: Mapped[str] = mapped_column(String(300))


class Workspace(TimestampMixin, Base):
    __tablename__ = "workspaces"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    name: Mapped[str] = mapped_column(String(200))
    owner_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))


class WorkspaceMember(TimestampMixin, Base):
    __tablename__ = "workspace_members"
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), primary_key=True)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    # owner | editor | operator | viewer  (only owner is used in Phase 1)
    role: Mapped[str] = mapped_column(String(20), default="owner")


class Blueprint(TimestampMixin, Base):
    __tablename__ = "blueprints"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    # Display metadata mirrored from the latest revision for fast listing.
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(Text, default="")
    category: Mapped[str] = mapped_column(String(40))
    # How the blueprint came to exist: builtin | imported | manual | cloned | duplicated
    origin: Mapped[str] = mapped_column(String(40), default="manual")
    source_blueprint_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    latest_version: Mapped[int] = mapped_column(Integer, default=1)
    created_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    revisions: Mapped[list[BlueprintRevision]] = relationship(
        back_populates="blueprint", order_by="BlueprintRevision.version", cascade="all, delete-orphan"
    )


class BlueprintRevision(TimestampMixin, Base):
    """An immutable manifest revision. A DB trigger rejects UPDATEs."""

    __tablename__ = "blueprint_revisions"
    __table_args__ = (UniqueConstraint("blueprint_id", "version"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    blueprint_id: Mapped[str] = mapped_column(ForeignKey("blueprints.id", ondelete="CASCADE"), index=True)
    version: Mapped[int] = mapped_column(Integer)
    manifest_version: Mapped[str] = mapped_column(String(20))
    manifest: Mapped[dict[str, Any]] = mapped_column(JsonType)
    changelog: Mapped[str] = mapped_column(Text, default="")
    created_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    blueprint: Mapped[Blueprint] = relationship(back_populates="revisions")


class DeviceInstance(TimestampMixin, Base):
    __tablename__ = "device_instances"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    blueprint_id: Mapped[str] = mapped_column(ForeignKey("blueprints.id", ondelete="RESTRICT"), index=True)
    blueprint_revision_id: Mapped[str] = mapped_column(ForeignKey("blueprint_revisions.id", ondelete="RESTRICT"))
    name: Mapped[str] = mapped_column(String(200))
    status: Mapped[str] = mapped_column(String(20), default="active")  # active | archived
    execution_mode: Mapped[str] = mapped_column(String(20), default="simulation")
    config: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)
    state: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)
    # Per-instance software extensions (populated by later phases / AI Studio).
    extensions: Mapped[list[Any]] = mapped_column(JsonType, default=list)
    version: Mapped[int] = mapped_column(Integer, default=1)
    last_simulated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    forked_from_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    forked_from_version: Mapped[int | None] = mapped_column(Integer, nullable=True)
    # Set when this instance was made with "duplicate" (fresh state, same setup).
    copied_from_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    # This twin's own look (home screens, apps, wallpaper). None = use the blueprint's.
    appearance: Mapped[dict[str, Any] | None] = mapped_column(JsonType, nullable=True)
    created_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    revision: Mapped[BlueprintRevision] = relationship()
    blueprint: Mapped[Blueprint] = relationship()
    binding: Mapped[DeviceBinding | None] = relationship(
        back_populates="instance", uselist=False, cascade="all, delete-orphan", passive_deletes=True
    )


class InstanceVersion(TimestampMixin, Base):
    __tablename__ = "instance_versions"
    __table_args__ = (UniqueConstraint("instance_id", "version"),)
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    instance_id: Mapped[str] = mapped_column(ForeignKey("device_instances.id", ondelete="CASCADE"), index=True)
    version: Mapped[int] = mapped_column(Integer)
    name: Mapped[str] = mapped_column(String(200))
    config: Mapped[dict[str, Any]] = mapped_column(JsonType)
    state: Mapped[dict[str, Any]] = mapped_column(JsonType)
    extensions: Mapped[list[Any]] = mapped_column(JsonType, default=list)
    reason: Mapped[str] = mapped_column(String(300))
    created_by: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True)


class InstanceEvent(Base):
    __tablename__ = "instance_events"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    instance_id: Mapped[str] = mapped_column(ForeignKey("device_instances.id", ondelete="CASCADE"), index=True)
    type: Mapped[str] = mapped_column(String(80))
    payload: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class DeviceBinding(Base):
    """Link between a digital twin and the real device that feeds it.

    The device authenticates with a secret token; only its SHA-256 is stored.
    """

    __tablename__ = "device_bindings"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    instance_id: Mapped[str] = mapped_column(
        ForeignKey("device_instances.id", ondelete="CASCADE"), unique=True, index=True
    )
    kind: Mapped[str] = mapped_column(String(40))  # e.g. phone
    token_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    # What the device told us about itself on connect (discovered properties).
    info: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    paired_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    last_seen_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    instance: Mapped[DeviceInstance] = relationship(back_populates="binding")


class DeviceCommand(Base):
    """A command waiting for, or delivered to, a real device."""

    __tablename__ = "device_commands"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    instance_id: Mapped[str] = mapped_column(ForeignKey("device_instances.id", ondelete="CASCADE"), index=True)
    command: Mapped[str] = mapped_column(String(80))
    params: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)
    # queued -> delivered -> done | failed | unsupported ; or expired
    status: Mapped[str] = mapped_column(String(20), default="queued", index=True)
    result: Mapped[dict[str, Any] | None] = mapped_column(JsonType, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    delivered_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class Asset(Base):
    """An uploaded image (e.g. a home-screen screenshot), owned by a workspace.

    Assets are immutable, so blueprints and instances can share them by id.
    """

    __tablename__ = "assets"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    content_type: Mapped[str] = mapped_column(String(40))
    size: Mapped[int] = mapped_column(Integer)
    data: Mapped[bytes] = mapped_column(LargeBinary)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class Rehearsal(Base):
    """A change to try on a throwaway copy of a real device, and what happened.

    The device picks up the change with a one-time code; only its SHA-256 is stored.
    """

    __tablename__ = "rehearsals"
    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    workspace_id: Mapped[str] = mapped_column(ForeignKey("workspaces.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    change: Mapped[str] = mapped_column(Text)
    checks: Mapped[list[Any]] = mapped_column(JsonType, default=list)
    # waiting -> running -> passed | caution | failed ; or stopped (could not finish, can be started again)
    status: Mapped[str] = mapped_column(String(20), default="waiting")
    code_hash: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    code_expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    device: Mapped[dict[str, Any]] = mapped_column(JsonType, default=dict)
    report: Mapped[dict[str, Any] | None] = mapped_column(JsonType, nullable=True)
    message: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
