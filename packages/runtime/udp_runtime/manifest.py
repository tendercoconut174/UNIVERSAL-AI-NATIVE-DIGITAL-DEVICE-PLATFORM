"""Device Manifest contract.

The manifest is the portable, versioned description of a device type. It is
shared by the cloud API, the local runtime and (later) edge runtimes, so it
lives in this package rather than in the web backend.

Every observed or inferred fact about real hardware carries a ``Provenance``
so that the platform never presents a guess as a fact.
"""

from __future__ import annotations

import re
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

MANIFEST_SCHEMA_VERSION = "1.0"
SUPPORTED_SCHEMA_VERSIONS = {"1.0"}

ProvenanceSource = Literal["discovered", "manufacturer", "user", "ai_inferred", "unknown"]
Category = Literal[
    "embedded",
    "iot",
    "smart_home",
    "robotics",
    "industrial",
    "sensor",
    "actuator",
    "network",
    "software",
    "electronics",
    "other",
]
InterfaceType = Literal[
    "wifi",
    "ethernet",
    "bluetooth",
    "ble",
    "usb",
    "serial",
    "mqtt",
    "http",
    "websocket",
    "ros2",
    "zigbee",
    "modbus",
    "virtual",
    "other",
]
ValueType = Literal["number", "integer", "boolean", "string", "enum", "object"]

_ID_RE = re.compile(r"^[a-z][a-z0-9_]*$")


class _Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Provenance(_Model):
    """Where a piece of information came from and how sure we are about it."""

    source: ProvenanceSource
    confidence: float = Field(1.0, ge=0.0, le=1.0)
    note: str | None = None

    @model_validator(mode="after")
    def _confidence_matches_source(self) -> "Provenance":
        if self.source == "unknown" and self.confidence > 0:
            raise ValueError("provenance with source 'unknown' must have confidence 0")
        if self.source == "ai_inferred" and self.confidence >= 1.0:
            raise ValueError("AI-inferred properties cannot have confidence 1.0")
        return self


class SourcedValue(_Model):
    """A hardware/firmware property value with provenance."""

    value: Any = None
    unit: str | None = None
    provenance: Provenance


class ValueSpec(_Model):
    type: ValueType
    unit: str | None = None
    minimum: float | None = None
    maximum: float | None = None
    enum: list[str] | None = None
    max_length: int | None = Field(None, ge=1)
    description: str | None = None

    @model_validator(mode="after")
    def _enum_needs_values(self) -> "ValueSpec":
        if self.type == "enum" and not self.enum:
            raise ValueError("enum values required when type is 'enum'")
        if self.minimum is not None and self.maximum is not None and self.minimum > self.maximum:
            raise ValueError("minimum must be <= maximum")
        return self

    def check(self, name: str, value: Any) -> Any:
        """Validate and coerce a value against this spec. Raises ValueError."""
        t = self.type
        if t in ("number", "integer"):
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise ValueError(f"'{name}' must be a number")
            if t == "integer":
                if float(value) != int(value):
                    raise ValueError(f"'{name}' must be an integer")
                value = int(value)
            else:
                value = float(value)
            if self.minimum is not None and value < self.minimum:
                raise ValueError(f"'{name}' must be >= {self.minimum}")
            if self.maximum is not None and value > self.maximum:
                raise ValueError(f"'{name}' must be <= {self.maximum}")
        elif t == "boolean":
            if not isinstance(value, bool):
                raise ValueError(f"'{name}' must be true or false")
        elif t == "string":
            if not isinstance(value, str):
                raise ValueError(f"'{name}' must be a string")
            if self.max_length is not None and len(value) > self.max_length:
                raise ValueError(f"'{name}' must be at most {self.max_length} characters")
        elif t == "enum":
            if value not in (self.enum or []):
                raise ValueError(f"'{name}' must be one of {self.enum}")
        elif t == "object":
            if not isinstance(value, dict):
                raise ValueError(f"'{name}' must be an object")
        return value


class StateField(ValueSpec):
    default: Any = None
    writable: bool = False


class ParamSpec(ValueSpec):
    required: bool = True


class CommandSpec(_Model):
    name: str
    description: str = ""
    params: dict[str, ParamSpec] = Field(default_factory=dict)
    # For the declarative behaviour engine: state_key -> param name to copy.
    sets: dict[str, str] = Field(default_factory=dict)

    @field_validator("name")
    @classmethod
    def _name(cls, v: str) -> str:
        if not _ID_RE.match(v):
            raise ValueError("command names must be snake_case identifiers")
        return v


class Capability(_Model):
    id: str
    name: str
    description: str = ""
    commands: list[str] = Field(default_factory=list)
    provenance: Provenance = Field(default_factory=lambda: Provenance(source="user"))


class Sensor(_Model):
    id: str
    name: str
    kind: str
    state_key: str | None = None
    unit: str | None = None
    range: tuple[float, float] | None = None
    accuracy: float | None = None
    provenance: Provenance


class Actuator(_Model):
    id: str
    name: str
    kind: str
    state_key: str | None = None
    provenance: Provenance


class Interface(_Model):
    type: InterfaceType
    name: str | None = None
    details: dict[str, Any] = Field(default_factory=dict)
    provenance: Provenance


class BehaviourModel(_Model):
    engine: str = "declarative"
    parameters: dict[str, Any] = Field(default_factory=dict)


class SimulationProfile(_Model):
    tick_seconds: float = Field(1.0, gt=0)
    max_catch_up_seconds: float = Field(6 * 3600, gt=0)
    parameters: dict[str, Any] = Field(default_factory=dict)


class DeploymentProfile(_Model):
    targets: list[Literal["cloud", "local", "edge"]] = Field(default_factory=lambda: ["cloud", "local"])
    runtime: str = "udp-runtime>=0.1"


class AppIcon(_Model):
    """An app on a phone's home screen. Twins show it but never run it."""

    id: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=40)
    color: str | None = Field(None, pattern=r"^#[0-9a-fA-F]{6}$")
    glyph: str | None = Field(None, max_length=2)


class Hotspot(_Model):
    """A tap area on a screenshot page, in percent of the screen."""

    id: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=40)
    x: float = Field(ge=0, le=100)
    y: float = Field(ge=0, le=100)
    w: float = Field(gt=0, le=100)
    h: float = Field(gt=0, le=100)


class HomePage(_Model):
    kind: Literal["apps", "screenshot"] = "apps"
    apps: list[AppIcon] = Field(default_factory=list, max_length=40)
    image: str | None = Field(None, max_length=64, description="Asset id of the screenshot")
    hotspots: list[Hotspot] = Field(default_factory=list, max_length=80)

    @model_validator(mode="after")
    def _check(self) -> "HomePage":
        if self.kind == "screenshot" and not self.image:
            raise ValueError("a screenshot page needs an image")
        return self


class Wallpaper(_Model):
    type: Literal["gradient", "color", "image"] = "gradient"
    value: str = Field("sunset", max_length=200)


class Appearance(_Model):
    """How the device looks: its home screens, apps and wallpaper.

    The twin reproduces the look; apps themselves never run in the twin.
    """

    kind: Literal["phone"] = "phone"
    aspect: float = Field(2.16, ge=1.3, le=2.6, description="Screen height / width")
    platform: Literal["ios", "android", "other"] = "other"
    wallpaper: Wallpaper = Field(default_factory=Wallpaper)
    pages: list[HomePage] = Field(min_length=1, max_length=10)
    dock: list[AppIcon] = Field(default_factory=list, max_length=6)
    lock_screen: bool = True
    source: Literal["screenshots", "app_list", "companion_app", "mixed"] = "app_list"


class DeviceManifest(_Model):
    manifest_version: str = MANIFEST_SCHEMA_VERSION
    device_id: str
    name: str = Field(min_length=1, max_length=200)
    category: Category = "other"
    description: str = ""
    manufacturer: SourcedValue | None = None
    model: SourcedValue | None = None
    hardware: dict[str, SourcedValue] = Field(default_factory=dict)
    firmware: dict[str, SourcedValue] = Field(default_factory=dict)
    sensors: list[Sensor] = Field(default_factory=list)
    actuators: list[Actuator] = Field(default_factory=list)
    capabilities: list[Capability] = Field(default_factory=list)
    commands: list[CommandSpec] = Field(default_factory=list)
    interfaces: list[Interface] = Field(default_factory=list)
    state_schema: dict[str, StateField] = Field(default_factory=dict)
    behaviour_model: BehaviourModel = Field(default_factory=BehaviourModel)
    simulation_profile: SimulationProfile = Field(default_factory=SimulationProfile)
    deployment_profile: DeploymentProfile = Field(default_factory=DeploymentProfile)
    tags: list[str] = Field(default_factory=list)
    appearance: Appearance | None = None

    @field_validator("manifest_version")
    @classmethod
    def _version(cls, v: str) -> str:
        if v not in SUPPORTED_SCHEMA_VERSIONS:
            raise ValueError(f"unsupported manifest_version {v!r}; supported: {sorted(SUPPORTED_SCHEMA_VERSIONS)}")
        return v

    @model_validator(mode="after")
    def _cross_references(self) -> "DeviceManifest":
        command_names = [c.name for c in self.commands]
        if len(command_names) != len(set(command_names)):
            raise ValueError("command names must be unique")
        for cap in self.capabilities:
            for c in cap.commands:
                if c not in command_names:
                    raise ValueError(f"capability '{cap.id}' references unknown command '{c}'")
        for item in [*self.sensors, *self.actuators]:
            if item.state_key and item.state_key not in self.state_schema:
                raise ValueError(f"'{item.id}' references unknown state key '{item.state_key}'")
        for cmd in self.commands:
            for key, param in cmd.sets.items():
                if key not in self.state_schema:
                    raise ValueError(f"command '{cmd.name}' sets unknown state key '{key}'")
                if param not in cmd.params:
                    raise ValueError(f"command '{cmd.name}' sets '{key}' from unknown param '{param}'")
        return self

    def command(self, name: str) -> CommandSpec | None:
        return next((c for c in self.commands if c.name == name), None)

    def default_state(self) -> dict[str, Any]:
        return {k: f.default for k, f in self.state_schema.items()}


def validate_manifest(data: dict[str, Any]) -> DeviceManifest:
    """Validate raw JSON data as a DeviceManifest (raises pydantic.ValidationError)."""
    return DeviceManifest.model_validate(data)


def manifest_json_schema() -> dict[str, Any]:
    return DeviceManifest.model_json_schema()
