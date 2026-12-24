# Rehearse

Find out what an update breaks before you run it. Rehearse tries a change on a throwaway copy of a Raspberry Pi or another Debian or Ubuntu device, and reports what would stop working. The real system is not changed.

"Rehearse" is a working name. The repository keeps its original one, Universal AI-Native Digital Device Platform.

## How it works

1. On the website, write down the change (`apt-get full-upgrade`, an edited setting) and any commands that must keep working.
2. Run the one line it gives you on the device. [`rehearse.py`](apps/web/public/rehearse.py) shows the change and asks before it starts.
3. It layers an empty scratch disk over the device's real disks with overlayfs, makes the change there as root, compares before and after, deletes the copy and sends the report.

It works without the website too, and then sends nothing:

```bash
sudo python3 rehearse.py --change "apt-get autoremove" --check 'python3 -c "import gpiozero"'
```

**Checked without asking:** for every service that starts with the device, whether its program, shared libraries, script and Python imports are there (nothing is started); half-installed packages; SSH, sudo, nginx and Apache settings.

**What a copy cannot tell you:** whether the device boots, how hardware and GPIO behave, or how a restarted service runs. The report adds a caution when a change touches one of these. Docker containers are not in the copy.

**Safety.** The website cannot reach a device; a person starts each rehearsal there. A code works for one rehearsal and one day, and only its hash is stored. The copy gets no disks, pins, service sockets, or rights to mount, reboot or load modules. It does share the network, and it is protection against accidents, not a sandbox for untrusted software.

**Why this and not another device manager?** Raspberry Pi Connect, balena and Mender roll updates out and roll them back. [`try`](https://github.com/binpash/try) previews a command's file changes with the same overlayfs technique. Rehearse answers a different question: will the things I depend on still work afterwards?

# Device lab

The first version of this project, digital twins of a simulated thermostat and of your phone, still works under **Device lab**.

## What you can do in the lab

- Sign up and get a workspace with the **Smart Thermostat** blueprint and **five independent instances**.
- Operate each instance with live controls: power, mode, target temperature, fan. A thermal simulation runs per instance (60× speed by default).
- Configure, rename, duplicate, fork, reset, archive, delete, compare and restore instances. Every change is a new version in the instance's history.
- Browse blueprints and their **Device Manifest**, where every hardware fact shows its provenance (discovered, manufacturer, user, AI-inferred with confidence, or unknown).
- Edit blueprint metadata (creates a new immutable revision), duplicate, export and import blueprints. Imported manifests run without code through the declarative engine.

## Clone your real phone

Tap **Clone my phone** (Home or My Devices). The platform creates a *Smartphone* twin and a one-time pairing link with a QR code.

1. Open the link on your phone (scan the QR from a laptop, or tap *Open on this phone*) and tap **Start**.
2. While that page stays open, the phone streams battery, tilt, heading, motion and shakes (and location if you allow it) into the twin every second.
3. From the twin you can **vibrate** the phone (Android browsers), **flash** its screen, **play sounds**, **show a message** and **change its screen colour**. Each command shows whether the phone ran it.

Under the hood this uses the `bridge:phone` engine: the twin's state is driven by the real device instead of a simulation. Tokens are stored only as SHA-256 hashes, and a new link disconnects the old one. Commands sent while the phone is offline wait up to 5 minutes. The same pairing and sync API (`/api/device-link/hello`, `/api/device-link/sync`) is what an ESP32 or other hardware will use.

## Copy the phone's look (any phone)

On a phone twin, tap **Copy the phone's look**:

- **From screenshots**: upload a screenshot of each home-screen page. Each becomes a page of the twin, and the app grid is turned into tap areas automatically (empty spots are skipped). Name the apps and fine-tune the grid if needed. Works for iPhone, Android and anything else that can take a screenshot.
- **Apps and wallpaper**: pick apps from a list (or type any name), choose dock apps, and pick a wallpaper or upload a photo.

The twin then works like the phone: lock screen with the live time, swipeable home screens, dock, live battery and status bar, and messages from the twin as notifications. Tapping an app explains that it can't open in the digital twin, because apps and their data stay on the real phone.

**Save as device** stores the look, plus what was discovered about the real phone (model, OS, screen), as a new blueprint. Open it later and create any number of independent instances; each can get its own look or be linked to a phone.

## Architecture

```
apps/web          Next.js 16 + React 19 + TypeScript + Tailwind 4 + shadcn/ui-style components
apps/api          FastAPI + Pydantic + SQLAlchemy 2 + Alembic, PostgreSQL (JSONB manifests)
packages/rehearse tests for apps/web/public/rehearse.py, the program that runs on the device
packages/runtime  udp-runtime: Device Manifest schema + portable virtual device runtime + CLI
```

The core relationship:

```
Blueprint ──< BlueprintRevision (immutable manifest, DB trigger blocks UPDATE)
                    └──< DeviceInstance (own state, config, extensions, version, lineage)
                              ├──< InstanceVersion (snapshot per change, restorable)
                              └──< InstanceEvent (commands, rejections, runtime events)
```

- **Runtime contract.** `udp_runtime.VirtualDevice(manifest, state, config)` executes commands (validated against the manifest), advances simulated time, emits events, supports subscriptions and reports health. It has no web, database or browser dependency, so the same package runs in the cloud API, on a laptop (`udp-runtime run`) and later on edge devices. Behaviour engines are pluggable (`builtin:thermostat`, `declarative`).
- **Instance isolation.** Each request locks one instance row, builds a runtime from that instance's pinned revision, state and config, and writes back only that row. The test suite proves that changing one instance leaves the other four unchanged.
- **Simulation.** Time advances lazily when an instance is read or commanded, so it works on free hosting that sleeps. Phase 3 adds background workers and streaming.

- **Device UIs.** `apps/web/src/components/device-ui` maps a behaviour engine to a realistic device face (`Full`) and card preview (`Mini`). The thermostat has one; any other device type falls back to controls generated from its manifest.

API docs are served by FastAPI at `/docs`. Main routes: `/api/auth/*`, `/api/blueprints/*`, `/api/instances/*`, `/api/workspace/summary`, `/api/schema/manifest`, `/api/health`.

## Run it locally

### With Docker (one command)

```bash
docker compose up --build
```

Open http://localhost:3000 and sign in as `demo@example.com` / `demo-password-123`, or create an account. API docs: http://localhost:8000/docs.

### Without Docker

Requires Python 3.11+, Node 20+ and a PostgreSQL database.

```bash
# backend
python -m venv .venv && source .venv/bin/activate
pip install -e packages/runtime -r apps/api/requirements-dev.txt
cd apps/api
cp .env.example .env            # edit DATABASE_URL if needed
alembic upgrade head
uvicorn app.main:app --reload   # http://localhost:8000

# frontend (new terminal)
cd apps/web
cp .env.example .env.local
npm install
npm run dev                     # http://localhost:3000
```

### Run a device locally with no platform at all

```bash
pip install -e packages/runtime
udp-runtime run --builtin smart_thermostat
> set_target_temperature value=23
> advance 120
> state
```

`udp-runtime validate my_device.json` checks a manifest; `udp-runtime schema` prints the JSON Schema.

## Tests

```bash
cd packages/runtime && pytest                 # runtime + manifest
cd apps/api && pytest                         # API, needs PostgreSQL; set TEST_DATABASE_URL
sudo python -m pytest packages/rehearse        # rehearsals, needs root on Linux
cd apps/web && npm run lint && npm run build  # frontend
```

The API tests run real Alembic migrations against PostgreSQL (default `postgresql://postgres@localhost:5432/udp_test`). The acceptance test is `apps/api/tests/test_instances.py::test_changing_one_instance_leaves_the_other_four_untouched`.

## Deploy

Frontend on Vercel, backend and database on Render (or Railway). Step-by-step: [docs/DEPLOY.md](docs/DEPLOY.md).

## License

Apache 2.0, see [LICENSE](LICENSE).
