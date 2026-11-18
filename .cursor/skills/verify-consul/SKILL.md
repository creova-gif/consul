---
name: verify-consul
description: Launch Consul (Next.js web dashboard on :3000 + Express orchestrator API on :8080), drive it the way a user would, and capture proof. Use when asked to verify behavior, reproduce a UI/API bug, QA a change, or produce before/after evidence for this repo.
---

# verify-consul

Consul is an npm-workspaces monorepo. Two processes matter for driving:

| Process | Command | Port | Surface |
|---|---|---|---|
| `@founderos/api` | `cd apps/api && npm run dev` (tsx watch) | 8080 | Express API, 35 `/api/v1/*` routes + `/health` |
| `@founderos/web` | `cd apps/web && npm run dev` (next dev) | 3000 | Next.js 14 dashboard, 16 routes + landing |

Other surfaces (not covered by the feature map): `bin/consul.js` standalone CLI (`npm run demo` runs `apps/api/dist/cli.js`), WhatsApp webhook routes, GCP Cloud Run deploy scripts in `infra/`.

## Launch

Run every command from the repo root (`quirky-darwin/`).

```bash
# Terminal 1 — API (tsx watch). No env vars required.
cd apps/api && npm run dev
# READY when stdout prints:
#   [FounderOS] Orchestrator API running on http://localhost:8080
# and `curl -sf http://localhost:8080/health` returns 200.

# Terminal 2 — Web. No env vars required.
cd apps/web && npm run dev
# READY when stdout prints `✓ Ready` AND `curl -sf -o /dev/null http://localhost:3000/` returns 200.
# First compile after boot is cold (next.config.js sets `config.cache = false`) — expect 10-60s.
```

Defaults make the stack fully functional offline — do NOT set provider keys for verification:

- `AI_PROVIDER` defaults to `simulation` (deterministic, offline, free — it IS a production path, not a mock).
- `GOOGLE_CLOUD_PROJECT` unset → `/health` reports `storageMode: "InMemoryStateStore (Local)"`.
- SQLite: the API creates `data/consul.db` itself on boot via `node:sqlite` (Node ≥22.5). There is no migration step and no seed data — an empty data dir IS the clean launch. On older Node it silently falls back to in-memory; check `data/consul.db` exists if your drive needs DB side-effects.
- `.env.example` keys (NVIDIA/Gemini/Claude keys, WhatsApp tokens) are optional live-provider config. Leave them unset.

**Port conflicts.** The API port is `PORT` env; the web port is `next dev -p`. The web→API base URL is `NEXT_PUBLIC_API_URL || http://localhost:8080` read per-page. If a user's own dev instance owns 8080/3000 (see Doctor), launch yours on alternates, e.g. `PORT=8081` and `NEXT_PUBLIC_API_URL=http://localhost:8081 npx next dev -p 3100`. Never drive an instance you didn't start (see Isolate).

**Filesystem hazard (this checkout).** The repo lives in an iCloud-synced `~/Documents` tree. Cold `readFileSync` calls inside `node_modules` can fail `ETIMEDOUT` and kill `tsx`/`next` at boot. If launch crashes with `errno: -60, code: 'ETIMEDOUT'`, materialize once then relaunch:

```bash
find . -type f -not -path './.git/*' -print0 | xargs -0 cat > /dev/null
```

**Teardown** is covered under Cleanup below — record each PID when you start it.

**Hazard — watcher restarts:** `tsx watch` (API) restarts whenever iCloud materializes files under `node_modules` (mtime bumps). On this machine's synced `~/Documents` volume that can loop for minutes; in-flight POSTs die with `Empty reply`. Check `api.log` for `Restarting...` lines. If a drive needs a stable API, run the built server instead: `cd apps/api && npm run build && node dist/index.js` (binds :8080, no watcher).

## Doctor

Run this first whenever anything looks off. It is read-only.

```bash
# Are both ports serving, and is the API the real Consul orchestrator?
curl -sf http://localhost:8080/health | grep '"service":"founderos-orchestrator"' \
  && curl -sf -o /dev/null -w '%{http_code}' http://localhost:3000/ | grep -q '^200$' \
  && echo CONSUL_UP
```

Then check *ownership*, not just reachability:

```bash
lsof -nP -iTCP:8080 -sTCP:LISTEN; lsof -nP -iTCP:3000 -sTCP:LISTEN
```

- `/health` also tells you what you're driving: `activeAIProvider` (`simulation` is expected for verification) and `storageMode` (`InMemoryStateStore (Local)` expected; `Firestore (ADC)` means somebody set `GOOGLE_CLOUD_PROJECT`).
- A listener you did not start on 8080/3000 is somebody else's dev instance — do NOT drive it; launch on alternate ports instead.
- Process alive but port silent for >90s with an iCloud-synced checkout → suspect the `ETIMEDOUT` materialization problem in Launch.
- Browse daemon: `~/.claude/skills/gstack/browse/dist/browse status` should answer. If the binary is missing, `cd ~/gstack && bun run build` rebuilds it (fallback copy at `~/gstack/browse/dist/browse`).

## Drive

Primary harness: the gstack `browse` CLI at `~/.claude/skills/gstack/browse/dist/browse` (set `B=~/.claude/skills/gstack/browse/dist/browse`). Always run it with a dedicated session so your tabs don't collide with other agents: set the env var `BROWSE_SESSION=verify-consul` on every browse command (there is no `--session` flag — the env var is the contract).

The loop that works for every feature:

```bash
B=~/.claude/skills/gstack/browse/dist/browse
export BROWSE_SESSION=verify-consul
$B goto http://localhost:3000/<route>
$B wait --networkidle
$B snapshot -i                         # lists interactive elements with @eN refs (stdout)
$B click @e3                           # act on a ref from THIS snapshot
$B screenshot <ev>/step.png            # screenshot takes a path argument
$B console --errors                    # capture JS errors as evidence
$B network                             # prove API calls actually fired
```

`snapshot -i` prints to stdout — save it with `> <ev>/snap.txt`; the `-o` flag is for annotated screenshots only and is ignored on plain snapshot.

Selector rules for this app:

- Take `snapshot -i` and use the `@eN` refs it prints — never hand-guess them, and never reuse refs across navigations.
- Stable text anchors that exist in the DOM: mode buttons `FOUNDER` / `ACCELERATOR` on the landing page, archetype cards (`B2B Enterprise SaaS`, ...), `CANVAS`/`CARDS` view toggle, tab buttons `RED_TEAM` / `STANDUP` / `DECISION_LOG` on `/dashboard/cofounder`, `Sign with <role> Key` on `/dashboard/vault`, persona buttons `ADVERSARIAL_CHALLENGER` / `TECHNICAL_CTO` / `COMMERCIAL_GTM` / `PRODUCT_COO`.
- The app is Tailwind+Lucide with almost no `data-testid` or `aria-label` attributes — text-content selectors and snapshot refs are the stable handles, coordinates are not.
- There is **no auth** on the dev stack — every route is directly visitable by URL.

Secondary harnesses:

- **API**: `curl` any `POST /api/v1/orchestrator/*` route with a JSON body (see `apps/api/src/index.ts` for the 35 routes; `/health` for the GET shape). Response bodies are evidence — save them.
- **DB side-effects**: `node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('data/consul.db');console.log(JSON.stringify(d.prepare('SELECT * FROM <table>').all(),null,1))"` — tables: `decision_records`, `proposal_evaluations`, `standup_logs`, `token_telemetry`, `byok_keys`.

## Evidence

Proof lands in `.cursor/skills/verify-consul/evidence/<UTC-timestamp>/` (create it per run: `EV=$(date -u +%Y%m%dT%H%M%SZ)`). Never delete another run's directory; never write evidence anywhere else.

Minimum proof for one feature:

1. A `snapshot -i > <ev>/before.txt` before acting and a `screenshot <ev>/after-<step>.png` after EACH structural action — the action and the resulting state, not just the final screen. A `text > <ev>/final.txt` dump is the cheapest way to grep end-state (e.g. `2 OF 2 SIGNED`, `Executed Tx:`) — the `-i` snapshot only lists interactive elements, not body text.
2. `network` output (or the `curl` response body saved to a file) proving any API call the feature is supposed to make.
3. `console --errors` output — empty is fine, but capture it.
4. Side-effect rows when the feature writes (`data/consul.db` tables above), dumped to `<ev>/side-effects.json`.

Standards:

- Exercise the real user path — clicks and form fills in the dashboard, or the app's own `/api/v1` endpoints. Do not poke `localStorage`, call React setters, or hit test-only endpoints (none exist anyway).
- The `simulation` AI provider is a real code path, not a mock — API-backed features are verifiable offline.
- `apps/web/app/dashboard/workforce/page.tsx` and `cofounder/page.tsx` swallow fetch failures and render deterministic fallback data. A pretty screenshot after a failed fetch is NOT proof — check `browse network` for the actual POST, or you have only proven the fallback renders.
- Known-broken path: `cofounder/page.tsx` and `components/SettingsModal.tsx` fetch relative `/api/v1/*` with no Next rewrite configured — those calls 404 in dev (see `features/cofounder.md` Gotchas). Proving this bug reproduces IS valid evidence.

## Cleanup

- Kill what you started, by PID — never `pkill next`/`pkill node`, which kills the user's own dev servers. If you launched via the helper, `bin/cleanup.sh` reads the recorded PIDs.
- Close only YOUR browse tab: `$B closetab`. NEVER `browse stop` — the daemon is a shared machine service, not something this run owns.
- Scratch state your drive wrote is listed in `<ev>/side-effects.json`. `data/consul.db` is local-first disposable state — deleting it resets the app to empty on next boot, but only delete it if you created it this run.
- Evidence survives teardown by definition: `evidence/` must still contain this run's directory after cleanup. If cleanup removed it, cleanup is the bug.

## Helpers

All helpers live in `.cursor/skills/verify-consul/bin/`, are executable, and assume the repo root as CWD.

```bash
# Start api+web in background, wait for readiness, print PIDs. Writes .verify-run.env
# (API_PID, WEB_PID, EV) at the repo root for doctor/cleanup to reuse.
bin/launch.sh

# Read-only health + ownership probe. Exits 0 only when the stack is worth driving.
bin/doctor.sh

# Kill only the PIDs recorded in .verify-run.env, close this session's browse tab,
# and confirm the evidence dir still exists. Idempotent.
bin/cleanup.sh
```

## Feature map

`features/README.md` indexes the mapped user-facing features; each file lists how to reach the feature, how to drive it, what proves it, and its known gotchas. When a drive fails, record the reason in that feature's `Gotchas` — never weaken the journey to make it pass.
