# Progress

## New direction: rehearse a change before making it

| Area | Status | Notes |
| --- | --- | --- |
| `rehearse.py` | Done | One file, standard library only; overlayfs copy with a size-capped scratch disk |
| Rehearsals API | Done | One-time codes, bounded reports, private to a workspace |
| Website | Done | Public front page and sample report, new rehearsal, live status, report |
| Tests | Done | Device program as root in CI, API, browser click-through with a real 31-package upgrade |

**Not yet verified:** a real Raspberry Pi. It was built and tested on x86 Ubuntu 24.04. The FAT boot partition is copied rather than layered, and that path was tested with an ext4 stand-in.

The phases below describe the first version, now the Device lab. AI Studio, the simulation lab and SD card cloning are parked.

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

## First real device: clone your phone

| Area | Status | Notes |
| --- | --- | --- |
| `bridge:phone` engine | Done | Twin state comes from the real device; telemetry validated against the manifest; no simulation |
| Smartphone blueprint | Done | Built-in catalog entry; sensors (battery, tilt, heading, motion, location) and commands (vibrate, flash, sound, message, screen colour) |
| Pairing | Done | One-tap "Clone my phone", QR code + link, token hashed, new link revokes the old, unlink |
| Device link API | Done | `hello` + 1 s `sync`: telemetry and events in, queued commands out, acks back (done / failed / unsupported), 5 min expiry |
| Phone page `/connect/<token>` | Done | No login needed; asks iPhone motion permission; optional location; keeps screen awake |
| Twin UI | Done | Live phone mockup that tilts with the real phone, controls, sensor tiles, discovered device info, command delivery list, live/offline badges |
| Tests | Done | 16 runtime, 29 API (5 device-link), Playwright: twin + emulated iPhone, sensors in, message/colour/vibrate/sound out, offline detection |

### Known limitations
- The phone page must stay open and on screen; browsers pause it in the background.
- Vibration works on Android browsers only (iPhone Safari has no vibration API; the command reports *unsupported*).
- Polling (1 s), not WebSockets.

## Full visual phone copy

| Area | Status | Notes |
| --- | --- | --- |
| Manifest `appearance` | Done | Optional, validated: pages (apps or screenshot + tap areas), dock, wallpaper, aspect, platform, lock screen |
| Images | Done | `POST /api/assets` (JPEG/PNG/WebP up to 2 MB, magic-number checked), per-workspace, shared by id |
| Per-twin look | Done | `PUT/DELETE /instances/{id}/appearance`; duplicates and forks keep it; falls back to the saved device's look |
| Save as device | Done | `POST /instances/{id}/save-as-device` makes a blueprint with the look and discovered model/OS/screen |
| Twin phone UI | Done | Lock screen, swipeable pages, dock, live status bar, notifications, side/home/back buttons, "can't open" sheet |
| Capture | Done | Screenshot upload with automatic tap-area detection (grid + empty-spot skipping), app list builder, wallpaper |
| Tests | Done | 17 runtime, 31 API; Playwright: screenshot upload (18/18 apps detected), rename, apps, save, lock/unlock, blocked app, save as device + instances |

### Next options
- AI labelling of screenshots (reads app names automatically); needs an AI API key.
- Android companion app that reads the installed app list, icons and wallpaper directly.
