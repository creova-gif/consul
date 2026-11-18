# Consul — Baseline Audit

Date: 2026-11-18 · Branch: `master` · Method: full repo read + live drive of the running app via `.cursor/skills/verify-consul` (evidence in `.cursor/skills/verify-consul/evidence/`).

This document classifies what exists today, what actually works, and what is simulated — with file-level evidence. "Code presence" was not counted as functionality; the web app was launched and driven through a real browser harness for proof.

## 1. Repository shape

```
apps/api    Express + TypeScript (tsx dev, tsc build, node --test). Port 8080.
apps/web    Next.js 14 App Router + Tailwind, 17 dashboard pages. Port 3000.
bin/        consul.js CLI entry (points at apps/api/src/cli.ts demo)
scripts/    dev.sh (launches both workspaces), cloudbuild/deploy shell
infra/      terraform + cloudbuild for GCP (Cloud Run / Cloud SQL)
docs/       product + security docs (aspirational; some predating code)
agents/     markdown persona/workforce definitions consumed by API
```

Runtime facts from a real launch (evidence run `20261118T193941Z`):

- `/health` → `{"status":"healthy","service":"founderos-orchestrator","activeAIProvider":"simulation","storageMode":"InMemoryStateStore (Local)"}`
- API default provider is **simulation** — no AI key required for local dev; NVIDIA NIM / Gemini / Claude adapters exist in `apps/api/src/ai/provider.ts`.
- Storage default is in-memory; `node:sqlite` path writes `data/consul.db` (gitignored) with 5 tables: `decision_records`, `proposal_evaluations`, `standup_logs`, `token_telemetry`, `byok_keys`.
- First cold web compile took ~9.5 min on this machine due to an iCloud-synced-volume I/O stall (`ETIMEDOUT` in `fs.readFileSync`) — environmental, not a code defect. The repo lives under `~/Documents` which is Desktop-and-Documents iCloud-synced; agents should expect intermittent read stalls.

## 2. Capability matrix

| Capability | Status | Evidence |
|---|---|---|
| Express API + 35 routes | Production functional (no auth) | `apps/api/src/index.ts` (~730 LoC) |
| AI provider abstraction (NIM/Gemini/Claude/simulation) | Functional; only `simulation` verified live | `apps/api/src/ai/provider.ts`, `/health` output |
| Token telemetry + cost accounting | Functional (sqlite) | `provider.ts` cost-per-token; `token_telemetry` table |
| Autonomous resolver (decompose → assign skills) | Deterministic simulation — produces plans/dispatches, no real execution runtime | `apps/api/src/agents/resolver.ts`; skills resolved from `agents/` markdown |
| Markdown workforce (agents/) | Prototype — human-readable skill definitions; no lifecycle, no sandboxed execution | `agents/*.md`, resolver |
| Co-founder engine (personas, evaluate, standup) | Functional API (persisted to sqlite); **UI broken** — see defect D1 | `agents/cofounder.ts`, `app/dashboard/cofounder/page.tsx` |
| Red-team / adversarial evaluation | Prototype — heuristic scoring, no live evidence retrieval | `agents/validator.ts`, `scorer.ts` |
| Dual-sig approval vault (API) | Prototype — in-memory `Map` queue, HMAC signatures with **hardcoded secret fallback**; restarts lose pending approvals | `agents/vault.ts:31-35` |
| Dual-sig vault (UI `/dashboard/vault`) | **UI-only implementation** — pure client state; never calls the API vault; driven and proven in evidence run | `app/dashboard/vault/page.tsx` |
| BYOK key vault | Functional storage (plaintext sqlite, unencrypted) | `provider.ts:setRuntimeKey` → `byok_keys` |
| Webhook ingest + queue | Functional shape; queue is in-memory; WhatsApp verify token path exists | `apps/api/src/routes/webhooks*`, `webhook-queue.ts` |
| CLI (`bin/consul.js`) | Deterministic demo — prints a canned pipeline via orchestrator | `apps/api/src/cli.ts` |
| Venture dashboards (cap table, covenants, data room, grants, regulatory, investors, mentors, applications, integrations, hardware, YC dossier) | Mostly functional read-model UIs over deterministic agent outputs; several pages seed placeholder data | `app/dashboard/*/page.tsx` (17 pages) |
| Tests | Present — 2 files (`agents.test.ts`, `e2e.test.ts`); `npm test` runs `node --test dist/**` and **requires `npm run build` first** (not wired) | `apps/api/package.json` |
| CI | None found in repo (`.github/` absent); cloudbuild files exist for deploy | root listing |

## 3. Confirmed defects

- **D1 — UI→API contract broken (HIGH).** `app/dashboard/cofounder/page.tsx` and `app/components/SettingsModal.tsx` fetch relative `/api/v1/*`, but `next.config.js` defines no rewrites/proxy. Browser calls hit Next on :3000 → 404. Other pages correctly use `process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'`. Fix: same base-URL pattern or a Next rewrite.
- **D2 — Hardcoded vault secret (CRITICAL).** `agents/vault.ts:35`: `process.env.VAULT_HMAC_SECRET || 'founderos_secure_vault_master_key_2026'`. Per the target architecture this fallback must be removed and signatures replaced with authenticated principals / asymmetric signatures — HMAC over a shared secret is not non-repudiation.
- **D3 — No authentication or authorization anywhere (CRITICAL).** `index.ts` mounts all 35 routes behind `cors()` (default, wide-open) and `express.json()` only. No auth middleware file exists. Every endpoint — including BYOK key storage and vault signing — is unauthenticated.
- **D4 — Vault pending queue is volatile (HIGH).** `pendingQueue: Map` in `agents/vault.ts`; process restart loses all pending approvals. Also contradicts "durable state" requirement.
- **D5 — Silent client-side fallback masks API failures (MEDIUM).** `workforce/page.tsx` (and similar) catch fetch errors and render deterministic seed data — the UI shows "success" when the API is down. Feature maps in verify-consul record this under Gotchas.
- **D6 — BYOK keys not actually persisted (MEDIUM).** `setByokKey` writes only a *masked* display copy to `byok_keys`; the usable key lives in `runtimeKeys` process memory and dies on restart. No plaintext leak, but "keys are stored locally" in the Settings UI is misleading — keys must be re-entered every boot.
- **D7 — Test gate not wired (MEDIUM).** `npm test` executes compiled JS under `dist/` but no script builds first; a fresh `npm test` either fails or tests stale output. No CI file present.
- **D8 — Vault UI claims "Executed Tx" it manufactured (MEDIUM honesty).** The page generates `0x…` tx hashes client-side with no external verification — matches the prompt's warning: "Authorization must never be treated as proof that an external action occurred."

## 4. Architecture debt

- Single-process, single-tenant assumptions throughout; no user/org entity in the data model.
- "Agents" are prompt→typed-JSON functions, not a runtime: no task state machine, retries, checkpoints, cancellation, tool calls, or durable execution.
- No memory/brain layer: sqlite holds 5 narrow operational tables; no entities, provenance, retrieval, or long-term memory.
- No tool registry or permission model; "integrations" are UI cards, not callable tools.
- Webhook queue in-memory; no durable jobs/events.
- Deploy scripts exist (Cloud Run) but the app as-is is unauthenticated and stateless-ish — deployment would expose everything.

## 5. Ten most consequential gaps (audit → target architecture)

1. **AuthN/AuthZ absent end-to-end** — identity, tenants, RBAC, authenticated signer principals.
2. **No real agent runtime** — need durable tasks, checkpoints, retries, tool invocation, streaming, cancellation (evaluate: native lightweight orchestrator vs Temporal vs LangGraph — ADR required).
3. **No Consul Brain** — memory schema, ingest pipeline, hybrid retrieval, provenance/citations, per-tenant scoping, correction/deletion, evals.
4. **Simulated success in product paths** — UI fallbacks, client-only vault, "executed tx" hashes without verification. Must separate Proposed→Authorized→Executing→Confirmed and never fabricate outcomes.
5. **Tool/integration layer missing** — MCP-compatible registry, schemas, permission tiers, side-effect classification, audit.
6. **Model gateway is thin** — provider adapters exist but no routing, budgets, fallbacks, capability detection, streaming, structured output guarantees.
7. **Security posture** — hardcoded secret, open CORS, no rate limits, plaintext keys, no audit trail, no injection defenses.
8. **Durability** — in-memory queues/vault/state must move to PostgreSQL (+pgvector) with migrations; sqlite is fine for local-first but the schema/ownership model doesn't exist.
9. **UX↔service integrity** — D1/D5 class bugs; every surface must call real services, errors must be honest, no silent sim.
10. **Testing/release gates** — no CI, build-before-test not wired, no E2E suite, no evals; `verify-consul` now provides the manual-drive loop but automated gates are absent.

## 6. Recommended implementation order

**Phase 0 (stabilize):** remove hardcoded secret (D2), add auth middleware + close CORS, fix D1 + D5, wire build→test, add minimal CI, persist vault queue.
**Phase 1:** agent contract + durable task execution + tool registry skeleton.
**Phase 2:** Consul Brain schema + ingest/retrieve + provenance on Postgres.
**Phase 3:** modes (Ask/Research/Plan/Execute), co-founder on real runtime, honest vault lifecycle.
**Phase 4+:** studio UX, business intelligence integration, GCP hardening — per roadmap doc.

Detailed per-subsystem design and ADRs follow in `docs/architecture/*` (next deliverable).

## 7. Phase 0 remediation log (2026-11-18, same session)

Fixed and verified live (launch → doctor → browser drive → evidence → cleanup; evidence in `.cursor/skills/verify-consul/evidence/20261118T200505Z/`):

- **D1 FIXED** — cofounder page + SettingsModal now use `NEXT_PUBLIC_API_URL || http://localhost:8080`. Browser proof: `POST :8080/api/v1/orchestrator/cofounder/evaluate → 200 (15ms)`; before the fix this call 404'd against Next.
- **D2 FIXED** — hardcoded `'founderos_secure_vault_master_key_2026'` removed. `VAULT_HMAC_SECRET` unset → ephemeral `crypto.randomBytes(32)` + loud boot warning (signatures honestly boot-scoped).
- **D3 PARTIALLY ADDRESSED** — `requireApiKey` middleware (`middleware/auth.ts`, timing-safe compare) guards `/api/v1/orchestrator/*` when `CONSUL_API_KEY` is set; verified 401/401/200 on a scratch port. Webhooks stay public (Meta verify-token scheme). Real users/RBAC remain Phase 3+ work; CORS narrowed to localhost:3000 (override: `CONSUL_CORS_ORIGIN`).
- **D4 FIXED** — vault queue persists to `vault_actions` table in `data/consul.db`; loads at boot, seeds only when empty. New hazard found & fixed: tests were writing to the app's DB — `CONSUL_DB_PATH` isolates them (`data/consul-test.db`).
- **D5 FIXED (workforce page)** — silent canned-plan fallback deleted; API failure now shows an explicit `resolveError` banner. Other pages with silent fallbacks remain to be swept (grep `catch` in `apps/web/app/**`).
- **D7 FIXED** — `npm test` now builds first and runs `node --test "dist/__tests__/*.test.js"` under an isolated DB; 19/19 pass. Minimal CI added (`.github/workflows/ci.yml`: install → api build → api test → web build).
- **D8 REMEDIATED** — server no longer mints a fake `0x` execution hash on approval (now stamps `authorizedAt` + `executionState: AWAITING_EXECUTION`); vault UI fetches the real persisted queue, signs via API, and shows "Authorized — awaiting external execution adapter." `executionTransactionHash` can only be set by a settlement adapter.

Remaining Phase 0 items not yet done: rate limiting, prompt-injection defenses, secrets-at-rest policy for BYOK (needs a real key store, not just masking).
