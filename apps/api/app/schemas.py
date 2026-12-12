from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ------------------------------------------------------------------ auth
class RegisterIn(BaseModel):
    email: str = Field(min_length=3, max_length=320, pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
    password: str = Field(min_length=8, max_length=200)
    name: str = Field("", max_length=200)


class LoginIn(BaseModel):
    email: str
    password: str


class UserOut(ORM):
    id: str
    email: str
    name: str


class WorkspaceOut(ORM):
    id: str
    name: str


class MeOut(BaseModel):
    user: UserOut
    workspace: WorkspaceOut
    role: str


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ------------------------------------------------------------ blueprints
class RevisionSummary(ORM):
    id: str
    version: int
    manifest_version: str
    changelog: str
    created_at: datetime


class RevisionOut(RevisionSummary):
    blueprint_id: str
    manifest: dict[str, Any]


class BlueprintOut(ORM):
    id: str
    name: str
    description: str
    category: str
    origin: str
    source_blueprint_id: str | None
    latest_version: int
    created_at: datetime
    instance_count: int = 0


class BlueprintDetail(BlueprintOut):
    revisions: list[RevisionSummary]
    latest: RevisionOut


class BlueprintCreateIn(BaseModel):
    manifest: dict[str, Any]
    changelog: str = "Initial revision"


class RevisionCreateIn(BaseModel):
    manifest: dict[str, Any]
    changelog: str = ""


class MetadataIn(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)
    description: str | None = None
    tags: list[str] | None = None
    changelog: str = ""


class DuplicateBlueprintIn(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)


class CreateInstancesIn(BaseModel):
    name: str | None = Field(None, max_length=200)
    count: int = Field(1, ge=1, le=50)
    revision: int | None = None
    config: dict[str, Any] = Field(default_factory=dict)


# ------------------------------------------------------------- instances
class InstanceOut(ORM):
    id: str
    name: str
    status: str
    execution_mode: str
    blueprint_id: str
    blueprint_name: str
    blueprint_version: int
    category: str
    config: dict[str, Any]
    state: dict[str, Any]
    extensions: list[Any]
    version: int
    forked_from_id: str | None
    forked_from_version: int | None
    created_at: datetime
    updated_at: datetime
    last_simulated_at: datetime


class InstanceDetail(InstanceOut):
    manifest: dict[str, Any]
    allowed_config_keys: list[str]
    health: dict[str, Any]


class StateOut(BaseModel):
    id: str
    version: int
    status: str
    state: dict[str, Any]
    last_simulated_at: datetime


class InstanceUpdateIn(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)
    config: dict[str, Any] | None = None


class CommandIn(BaseModel):
    command: str
    params: dict[str, Any] = Field(default_factory=dict)


class CommandOut(BaseModel):
    ok: bool
    command: str
    params: dict[str, Any]
    state: dict[str, Any]
    events: list[dict[str, Any]]
    error: str | None
    instance_version: int


class CopyIn(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)


class RestoreIn(BaseModel):
    version: int


class VersionOut(ORM):
    version: int
    name: str
    config: dict[str, Any]
    state: dict[str, Any]
    reason: str
    created_at: datetime


class EventOut(ORM):
    id: int
    type: str
    payload: dict[str, Any]
    created_at: datetime


class DiffRow(BaseModel):
    key: str
    a: Any
    b: Any
    equal: bool


class CompareOut(BaseModel):
    a: InstanceOut
    b: InstanceOut
    state: list[DiffRow]
    config: list[DiffRow]
    same_blueprint_revision: bool


class SummaryOut(BaseModel):
    workspace: WorkspaceOut
    blueprints: int
    instances: int
    active_instances: int
    archived_instances: int
    recent_events: list[dict[str, Any]]
