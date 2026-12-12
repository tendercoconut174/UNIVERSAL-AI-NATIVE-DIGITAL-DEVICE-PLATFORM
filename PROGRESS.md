# Progress

## Phase 1: Digital twin foundation (this release)

| Area | Status | Notes |
| --- | --- | --- |
| Monorepo, Docker Compose, CI | Done | `docker compose up --build`; GitHub Actions runs runtime, API and web checks |
| Auth and workspace | Done | Email + password, JWT bearer tokens, one workspace per user, membership roles table ready for sharing |
| Device Manifest schema v1.0 | Done | Pydantic, strict (`extra=forbid`), cross-reference checks, JSON Schema at `/api/schema/manifest` |
| Provenance and confidence | Done | discovered / manufacturer / user / ai_inferred / unknown; unknown must be 0 confidence, AI-inferred can never be 1.0 |
| Blueprint registry | Done | View, edit metadata (new revision), add revisions, duplicate, import, export, create instances; revisions immutable (DB trigger) |
| Instance engine | Done | Create (N at once), duplicate, fork (with lineage), rename, configure, archive, delete, compare, reset, restore; own state, config, extensions, history |
| Portable runtime (`udp-runtime`) | Done | Separate package, no web/DB deps; commands, validation, events, subscriptions, health, simulation; runs in the API and locally via CLI |
| Emulated device | Done | Smart Thermostat with thermal model, heating/cooling, hysteresis, humidity, energy |
| Declarative engine | Done | Imported manifests run without code (`commands[].sets`) |
| UI | Done | Home, My Devices (live), Blueprints, blueprint detail, device workspace (live controls, config, history, events, manifest), compare |
| Deploy config | Done | `render.yaml`, `railway.json`, Vercel root `apps/web`; see `docs/DEPLOY.md` |
| Tests | Done | 14 runtime tests, 17 API tests against real PostgreSQL incl. "one instance changed, four untouched" |

### Verified
- `pytest` in `packages/runtime` and `apps/api` (against PostgreSQL 16).
- `npm run lint` and `npm run build` in `apps/web`.
- Docker images for API and web built and run together; Playwright click-through of login, devices, live controls, history, compare and blueprint pages with no console errors.

### Not yet verified
- Real Render / Vercel / Railway deployments (need the owner's accounts).

### Known limitations
- Simulation advances lazily when an instance is read or commanded (no background worker yet). Good for cloud hosting that sleeps; Phase 3 adds a streaming runtime.
- Live UI uses 2–3 s polling, not WebSockets.
- Only the workspace owner role is used; blueprint sharing is not exposed yet.
- Instances stay pinned to their blueprint revision; there is no "upgrade instance to new revision" action yet.

## Phase 1.1: Cleanup tools and real device UI

| Area | Status | Notes |
| --- | --- | --- |
| Bulk select on My Devices | Done | Select all, select copies (duplicated or forked), compare two, bulk archive/unarchive, bulk delete with confirmation |
| Bulk select on Blueprints | Done | Select all, select duplicates (same device fingerprint, oldest kept), bulk delete; blueprints with devices need explicit "delete with devices" |
| Built-in catalog | Done | Re-add the Smart Thermostat after deleting it |
| Device UI registry | Done | `apps/web/src/components/device-ui`: each behaviour engine can register a realistic `Full` and `Mini` UI; others fall back to generic manifest controls |
| Realistic thermostat | Done | Round dial you can drag, keyboard support, hardware buttons, heating/cooling colours, mini dial on device cards |

## Next phases
- **Phase 2 – AI Studio:** natural-language customisation producing reviewable change plans (manifest diffs, behaviour extensions) applied to one instance at a time, with provenance `ai_inferred`.
- **Phase 3 – Simulation lab and connectivity:** background runtime workers, Redis event bus, WebSocket streaming, scenarios; MQTT/HTTP/WebSocket/serial/BLE adapters with simulators; discovery and cloning wizard.
- **Phase 4 – Agents, collaboration and export:** MCP server per instance, API keys and scopes, sharing with roles, export bundles (`udp-runtime` + manifest + state) for local and edge, physical sync.
