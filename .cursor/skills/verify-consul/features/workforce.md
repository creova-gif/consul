# Workforce / Autonomous Resolver

`/dashboard/workforce` — the "Workforce Made of Markdown": six role `.md` skill files as inspectable agent definitions, plus the Autonomous Resolver that decomposes a founder goal into a multi-skill execution DAG via `POST /api/v1/orchestrator/resolve`.

## Sub-features

- Markdown workforce roster (CCO / CFO / GC / Growth / Capital Markets / SDG-8 auditor) with editable skill text + `handleSaveSkill`
- Founder-goal input → `Execute Resolver` → task decomposition plan (per-skill objective, assigned role, status, insights)
- Server side: `POST /api/v1/orchestrator/resolve`, `GET /api/v1/orchestrator/skills`, `GET /api/v1/orchestrator/skills/:id`

## How to get to it (user POV)

Sidebar → Workforce, or `http://localhost:3000/dashboard/workforce`.

## Driving it with browse

```bash
$B goto http://localhost:3000/dashboard/workforce
$B snapshot -i
$B click @e<execute-resolver>
$B wait --networkidle
$B network                # PROOF POINT: POST to :8080/api/v1/orchestrator/resolve must appear with 200
$B screenshot <ev>/dag.png

# API contract (independent of the page):
curl -s -X POST http://localhost:8080/api/v1/orchestrator/resolve \
  -H 'Content-Type: application/json' \
  -d '{"request":{"founderGoal":"Scale cold-chain coverage","startupContext":{"name":"SolarCold","stage":"Pre-Seed","vertical":"AGRITECH_SUPPLYCHAIN"}}}' | tee <ev>/resolve.json
curl -s http://localhost:8080/api/v1/orchestrator/skills | tee <ev>/skills.json
```

## Gotchas

- **Former silent fallback, REMOVED (2026-11-18):** the catch used to render a plausible canned plan when the API was down. It now shows a rose `resolveError` banner ("Resolver unavailable — Consul API at <url> did not respond"). Proof of a live drive still requires `network` showing `POST :8080/api/v1/orchestrator/resolve → 200` — seeing the banner is a *failure* result, not a pass.
- `handleSaveSkill` only sets a 3s success toast — it does NOT persist to `apps/api/src/skills/*.md`. Don't claim save works; the file on disk is the source of truth.
- Under the `simulation` provider the resolver output is deterministic — diff `resolve.json` across runs if checking for regressions.
