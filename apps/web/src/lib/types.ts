export type ProvenanceSource = "discovered" | "manufacturer" | "user" | "ai_inferred" | "unknown";
export interface Provenance { source: ProvenanceSource; confidence: number; note?: string | null }
export interface SourcedValue { value: unknown; unit?: string | null; provenance: Provenance }
export interface ValueSpec {
  type: "number" | "integer" | "boolean" | "string" | "enum" | "object";
  unit?: string | null; minimum?: number | null; maximum?: number | null; enum?: string[] | null; description?: string | null;
}
export interface StateField extends ValueSpec { default?: unknown; writable?: boolean }
export interface ParamSpec extends ValueSpec { required?: boolean }
export interface CommandSpec { name: string; description: string; params: Record<string, ParamSpec> }
export interface Manifest {
  manifest_version: string; device_id: string; name: string; category: string; description: string;
  manufacturer?: SourcedValue | null; model?: SourcedValue | null; appearance?: Appearance | null;
  hardware: Record<string, SourcedValue>; firmware: Record<string, SourcedValue>;
  sensors: { id: string; name: string; kind: string; state_key?: string | null; unit?: string | null; provenance: Provenance }[];
  actuators: { id: string; name: string; kind: string; state_key?: string | null; provenance: Provenance }[];
  capabilities: { id: string; name: string; description: string; commands: string[] }[];
  commands: CommandSpec[];
  interfaces: { type: string; name?: string | null; details: Record<string, unknown>; provenance: Provenance }[];
  state_schema: Record<string, StateField>;
  behaviour_model: { engine: string; parameters: Record<string, unknown> };
  simulation_profile: { tick_seconds: number; parameters: Record<string, unknown> };
  deployment_profile: { targets: string[]; runtime: string };
  tags: string[];
}
export interface User { id: string; email: string; name: string }
export interface Workspace { id: string; name: string }
export interface Me { user: User; workspace: Workspace; role: string }
export interface RevisionSummary { id: string; version: number; manifest_version: string; changelog: string; created_at: string }
export interface Revision extends RevisionSummary { blueprint_id: string; manifest: Manifest }
export interface Blueprint {
  id: string; name: string; description: string; category: string; origin: string;
  source_blueprint_id: string | null; latest_version: number; created_at: string; instance_count: number;
  device_id: string; engine: string; fingerprint: string;
}
export interface BlueprintDetail extends Blueprint { revisions: RevisionSummary[]; latest: Revision }
export type DeviceState = Record<string, unknown>;
export interface Instance {
  id: string; name: string; status: "active" | "archived"; execution_mode: string;
  blueprint_id: string; blueprint_name: string; blueprint_version: number; category: string; engine: string;
  config: Record<string, unknown>; state: DeviceState; extensions: unknown[]; version: number;
  forked_from_id: string | null; forked_from_version: number | null; copied_from_id: string | null; online?: boolean | null;
  created_at: string; updated_at: string; last_simulated_at: string;
}
export interface InstanceDetail extends Instance {
  manifest: Manifest; allowed_config_keys: string[]; health: Record<string, unknown>;
  supports_binding: boolean; binding: DeviceBinding | null;
  appearance: Appearance | null; appearance_source: "instance" | "blueprint" | null;
}
export interface DeviceBinding {
  kind: string; paired: boolean; online: boolean; paired_at: string | null; last_seen_at: string | null; info: Record<string, unknown>;
}
export interface DeviceCommandRow {
  id: number; command: string; params: Record<string, unknown>; status: string; result: Record<string, unknown> | null;
  created_at: string; delivered_at: string | null; completed_at: string | null;
}
export interface Pairing { token: string; connect_path: string; instance_id: string }
export interface ClonePhone extends Pairing { instance: InstanceDetail }
export interface InstanceVersion { version: number; name: string; config: Record<string, unknown>; state: DeviceState; reason: string; created_at: string }
export interface DeviceEventRow { id: number; type: string; payload: Record<string, unknown>; created_at: string }
export interface CommandResult { ok: boolean; command: string; params: Record<string, unknown>; state: DeviceState; events: { type: string; payload: Record<string, unknown> }[]; error: string | null; instance_version: number; delivery?: string | null }
export interface DiffRow { key: string; a: unknown; b: unknown; equal: boolean }
export interface Compare { a: Instance; b: Instance; state: DiffRow[]; config: DiffRow[]; same_blueprint_revision: boolean }
export interface Summary {
  workspace: Workspace; blueprints: number; instances: number; active_instances: number; archived_instances: number;
  recent_events: { instance_id: string; instance_name: string; type: string; payload: Record<string, unknown>; created_at: string }[];
}
export interface BulkResult { deleted: string[]; updated: string[]; skipped: { id: string; reason: string; instance_count?: number }[]; instances_deleted: number }
export interface CatalogItem { key: string; name: string; category: string; description: string }

/* ------------------------------------------------------------- device look */
export interface AppIcon { id: string; name: string; color?: string | null; glyph?: string | null }
export interface Hotspot { id: string; name: string; x: number; y: number; w: number; h: number }
export interface HomePage { kind: "apps" | "screenshot"; apps: AppIcon[]; image?: string | null; hotspots: Hotspot[] }
export interface Appearance {
  kind?: "phone"; aspect: number; platform: "ios" | "android" | "other";
  wallpaper: { type: "gradient" | "color" | "image"; value: string };
  pages: HomePage[]; dock: AppIcon[]; lock_screen: boolean;
  source: "screenshots" | "app_list" | "companion_app" | "mixed";
}
export interface AssetOut { id: string; content_type: string; size: number }

/* -------------------------------------------------------------- rehearsals */
export type RehearsalStatus = "waiting" | "running" | "stopped" | "passed" | "caution" | "failed";
export interface RehearsalDevice { name?: string; model?: string; os?: string; arch?: string; kernel?: string }
export interface CommandRun { code: number; output: string; seconds: number }
export interface RehearsalReport {
  result: "passed" | "caution" | "failed"; problems: string[]; cautions: string[];
  change: CommandRun;
  checks: { name: string; command: string; auto: boolean; before: CommandRun; after: CommandRun }[];
  packages: { name: string; before: string | null; after: string | null }[];
  services_checked: number;
  files: { added: number; changed: number; removed: number; listed: { path: string; kind: "added" | "changed" | "removed" }[]; more: number };
  skipped: string[]; written_bytes: number; seconds: number;
}
export interface RehearsalSummary {
  id: string; title: string; status: RehearsalStatus; device: RehearsalDevice;
  created_at: string; started_at: string | null; finished_at: string | null;
}
export interface Rehearsal extends RehearsalSummary { change: string; checks: string[]; report: RehearsalReport | null; message: string }
export interface RehearsalWithCode extends Rehearsal { code: string }
