from __future__ import annotations

from datetime import datetime
from typing import Annotated, Any, Literal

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
    device_id: str = ""
    engine: str = ""
    fingerprint: str = ""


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
    engine: str = ""
    config: dict[str, Any]
    state: dict[str, Any]
    extensions: list[Any]
    version: int
    forked_from_id: str | None
    forked_from_version: int | None
    copied_from_id: str | None
    online: bool | None = None
    created_at: datetime
    updated_at: datetime
    last_simulated_at: datetime


class InstanceDetail(InstanceOut):
    manifest: dict[str, Any]
    allowed_config_keys: list[str]
    health: dict[str, Any]
    supports_binding: bool = False
    binding: dict[str, Any] | None = None
    appearance: dict[str, Any] | None = None
    appearance_source: str | None = None  # "instance" | "blueprint" | None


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
    # For twins of real devices: queued | waiting_for_device | twin_only
    delivery: str | None = None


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


class BulkIdsIn(BaseModel):
    ids: list[str] = Field(min_length=1, max_length=500)


class BulkArchiveIn(BulkIdsIn):
    archived: bool = True


class BulkBlueprintDeleteIn(BulkIdsIn):
    delete_instances: bool = False


class BulkResultOut(BaseModel):
    deleted: list[str] = Field(default_factory=list)
    updated: list[str] = Field(default_factory=list)
    skipped: list[dict[str, Any]] = Field(default_factory=list)
    instances_deleted: int = 0


class CatalogItem(BaseModel):
    key: str
    name: str
    category: str
    description: str


class PairingOut(BaseModel):
    token: str
    connect_path: str
    instance_id: str


class ClonePhoneIn(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=200)


class ClonePhoneOut(PairingOut):
    instance: InstanceDetail


class DeviceHelloIn(BaseModel):
    info: dict[str, Any] = Field(default_factory=dict)


class DeviceSyncIn(BaseModel):
    state: dict[str, Any] = Field(default_factory=dict)
    events: list[dict[str, Any]] = Field(default_factory=list, max_length=50)
    acks: list[dict[str, Any]] = Field(default_factory=list, max_length=100)


class DeviceCommandOut(ORM):
    id: int
    command: str
    params: dict[str, Any]
    status: str
    result: dict[str, Any] | None
    created_at: datetime
    delivered_at: datetime | None
    completed_at: datetime | None


# ------------------------------------------------------------- looks and images
class AssetIn(BaseModel):
    data_url: str = Field(max_length=3_000_000)


class AssetOut(BaseModel):
    id: str
    content_type: str
    size: int


class AppearanceIn(BaseModel):
    appearance: dict[str, Any]


class SaveAsDeviceIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: str = Field("", max_length=2000)


# ------------------------------------------------------------ rehearsals
Check = Annotated[str, Field(min_length=1, max_length=500, pattern=r"^[^\r\n\x00]+$")]


class RehearsalIn(BaseModel):
    title: str = Field("", max_length=200)
    change: str = Field(min_length=1, max_length=4000, pattern=r"^[^\x00]*\S[^\x00]*$")
    checks: list[Check] = Field(default_factory=list, max_length=20)


class RehearsalSummary(ORM):
    id: str
    title: str
    status: str
    device: dict[str, Any]
    created_at: datetime
    started_at: datetime | None
    finished_at: datetime | None


class RehearsalOut(RehearsalSummary):
    change: str
    checks: list[str]
    report: dict[str, Any] | None
    message: str


class RehearsalWithCode(RehearsalOut):
    """Only returned when a code is made; the code itself is never stored."""

    code: str


# What a device may send. Everything is bounded because devices are not trusted.
Line = Annotated[str, Field(max_length=2000)]


class DeviceInfo(BaseModel):
    name: str = Field("", max_length=200)
    model: str = Field("", max_length=200)
    os: str = Field("", max_length=200)
    arch: str = Field("", max_length=200)
    kernel: str = Field("", max_length=200)


class RehearsalStartIn(BaseModel):
    device: DeviceInfo


class RehearsalStoppedIn(BaseModel):
    message: str = Field(max_length=1000)


class CommandRun(BaseModel):
    code: int
    output: str = Field("", max_length=8000)
    seconds: float = 0


class CheckRun(BaseModel):
    name: str = Field(max_length=500)
    command: str = Field(max_length=500)
    auto: bool = False
    before: CommandRun
    after: CommandRun


class PackageChange(BaseModel):
    name: str = Field(max_length=300)
    before: str | None = Field(None, max_length=300)
    after: str | None = Field(None, max_length=300)


class FileChange(BaseModel):
    path: str = Field(max_length=4096)
    kind: Literal["added", "changed", "removed"]


class FileChanges(BaseModel):
    added: int = Field(ge=0)
    changed: int = Field(ge=0)
    removed: int = Field(ge=0)
    listed: list[FileChange] = Field(default_factory=list, max_length=300)
    more: int = Field(0, ge=0)


class RehearsalReportIn(BaseModel):
    result: Literal["passed", "caution", "failed"]
    problems: list[Line] = Field(default_factory=list, max_length=50)
    cautions: list[Line] = Field(default_factory=list, max_length=50)
    change: CommandRun
    checks: list[CheckRun] = Field(default_factory=list, max_length=30)
    packages: list[PackageChange] = Field(default_factory=list, max_length=2000)
    services_checked: int = Field(0, ge=0)
    files: FileChanges
    skipped: list[Line] = Field(default_factory=list, max_length=50)
    written_bytes: int = Field(0, ge=0)
    seconds: float = 0
    agent_version: str = Field("", max_length=20)
    device: DeviceInfo
