# Agentic Co-Founder

`/dashboard/cofounder` — adversarial red-team personas that evaluate proposals, run async standups, and keep an immutable ADR decision log. API-backed (`/api/v1/orchestrator/cofounder/*`) writing to `proposal_evaluations` / `decision_records` / `standup_logs` in `data/consul.db`.

## Sub-features

- Persona picker: `ADVERSARIAL_CHALLENGER`, `TECHNICAL_CTO`, `COMMERCIAL_GTM`, `PRODUCT_COO`
- Tabs: `RED_TEAM` (proposal title + description → evaluate), `STANDUP` (async morning standup), `DECISION_LOG` (ADR list, seeded with ADR-001..003 fallback)
- Server side: `POST /api/v1/orchestrator/cofounder/evaluate`, `POST .../standup`, `GET|POST .../decisions`

## How to get to it (user POV)

Sidebar → Co-Founder, or directly `http://localhost:3000/dashboard/cofounder`.

## Driving it with browse + curl + sqlite

```bash
$B goto http://localhost:3000/dashboard/cofounder
$B snapshot -i
$B click @e<persona-technical-cto>
# fill proposal title/description fields, click the evaluate button
$B fill 'input' 'Test proposal: launch M-Pesa escrow'
$B click @e<evaluate>
$B wait --networkidle
$B network            # PROOF POINT: did POST /api/v1/orchestrator/cofounder/evaluate fire, and what status?
$B screenshot <ev>/eval.png

# Independent API proof (the real contract the UI should be calling):
curl -s -X POST http://localhost:8080/api/v1/orchestrator/cofounder/evaluate \
  -H 'Content-Type: application/json' \
  -d '{"persona":"TECHNICAL_CTO","proposalTitle":"t","proposalDescription":"d","companyContext":{"name":"x","stage":"Seed"}}' | tee <ev>/evaluate.json

# Side-effect proof:
node -e "const{DatabaseSync}=require('node:sqlite');const d=new DatabaseSync('data/consul.db');console.log(JSON.stringify(d.prepare('SELECT id,persona,verdict,strategic_score FROM proposal_evaluations ORDER BY created_at DESC LIMIT 3').all(),null,1))" > <ev>/side-effects.json
```

## Gotchas

- **Former defect, FIXED (2026-11-18):** this page used to fetch `/api/v1/...` relative → 404 against Next, swallowed by `catch`. It now uses `NEXT_PUBLIC_API_URL || http://localhost:8080` like the other pages, and surfaces API failures via a visible `apiError` banner under each submit button. Proof of the fixed path: `network` shows `POST http://localhost:8080/api/v1/orchestrator/cofounder/evaluate → 200`. Regression signal: a request to `:3000/api/v1/...`, or a rose-colored error banner rendering.
- `handleEvaluate`/`handleStandup` catch-and-keep-state means a FAILED call is indistinguishable from a pending one without the `network` log — always capture it.
- `DECISION_LOG` renders three hardcoded fallback ADRs — their presence is not proof the API's `decision_records` table was read. Cross-check with `curl http://localhost:8080/api/v1/orchestrator/cofounder/decisions`.
