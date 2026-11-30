# Testing & Evaluation Evidence — Consul

2026-11-30 · all results from this machine, this revision

## Automated suite (verified this session)

```
apps/api: 107 tests / 17 suites / 0 fail  (node:test, dist/, isolated per-file DBs)
apps/web: tsc --noEmit clean; next build green (25 routes)
```

| Lane | Coverage | Command |
|---|---|---|
| API unit/integration | agents, runtime, webauthn, auth, settlement, venture, stripe-webhook, vault, byok, intake, decisions, e2e, **orgs (7), sessions (6)** | `cd apps/api && npm test` |
| Web build | all 25 routes compile + typecheck | `cd apps/web && npm run build` |
| Test isolation | per-file `CONSUL_DB_PATH` via `isolate-db.ts` (fixes the shared-DB flake that caused 11/94 failures in the gstack lane) | baked into every test file |

## New coverage added this cycle

- `orgs.test.ts` — org CRUD, role round-trip, last-member removal, invite lifecycle + email normalization, application org-scoping, two-org isolation.
- `sessions.test.ts` — session lifecycle, event ordering + `?after=` cursor resume, member role update/removal, presence heartbeat, handoff event, org isolation.
- Webhook hardening verified implicitly: unsigned webhook → `verified:false` + `FAILED`; WhatsApp unsigned milestone intent refused (manual code path; add route-level test when HTTP harness lands — B40).

## Known gaps (honest)

- **Zero frontend/browser tests** — no Playwright, no a11y lane (B39).
- Route-level authz matrix untested — org/session role checks verified at DB level + by inspection; HTTP-level tests need a supertest-style harness (B40).
- AI output quality unmeasured — no eval suite for agent outputs (promptfoo/deepeval deferred; simulation provider makes deterministic evals feasible — backlog).
- Performance/load untested; SSE poll cadence verified by design (400ms, 5-min cap, resume token) not under load.
- `npm run dev` script verified by inspection only (dataless-file incident showed working-tree fragility; rematerialized).

## Evidence artifacts

- `.agents/` verify-consul harness (gitignored host tooling): launch/doctor/cleanup + per-feature checklists — usable for Phase 7 browser evidence.
- `docs/architecture/current-state-audit.md` — pre-change baseline with file:line citations.
- `docs/product/remaining-backlog.md` — B1–B42 tracked status.
