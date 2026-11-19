# Consul — Implementation Roadmap

Status: ACTIVE · Each phase ships a **working vertical slice**, not a layer of scaffolding. Phase 0 already landed (`22bc278`).

## Phase 0 — Baseline & stabilization ✅ DONE (2026-11-18)

Audit + verify-consul skill + hardcoded-secret removal + auth middleware + vault persistence + fetch-bug fix + honest error states + wired tests + CI. See audit §7.

## Phase 1 — Execution spine (the next tranche)

Exit criteria: a `POST /api/v1/orchestrator/resolve` creates a **persisted run** visible at `/api/v1/runs/:id` with live status; killing the API mid-run and restarting resumes it; the workforce page reads real run state.

- [x] `runs`, `run_tasks`, `run_events` tables in sqlite (steps realized as the durable event trail; PG migration deferred to the Phase 4 data-model work)
- [x] `ExecutionBackend` interface + `LocalBackend` (in-process, checkpointed, `resumeOrphans` on boot — proven by restart test)
- [x] `AgentContract` type + resolver wrapped as `decompose → execute_skill × N → aggregate` run; all orchestrator agent routes (scorer, mentor/investor matchers, analyst, escrow, cofounder evaluate/standup) now run through `agent.invoke` tasks via `runAgentSync` — every call returns a `runId`
- [x] `ModelGateway` (`runtime/model-gateway.ts`) — per-run call budgets (`CONSUL_MODEL_MAX_CALLS_PER_RUN`, default 50), provider→simulation fallback flagged `fellBackToSimulation`, `completeJson` required-key validation; wired into `resolver.execute_skill` (decompose still calls the agent's internal provider — noted gap)
- [x] Rate limiting — in-memory fixed-window limiter on `/api/v1` (`CONSUL_RATE_LIMIT_PER_MINUTE`, default 120; shared store needed for multi-instance)
- [x] Workforce page renders run timeline — fetches `GET /api/v1/runs/:id` after resolve and shows real task statuses + runId
- [x] Swept `apps/web/**` — removed fabricated disbursement (`MPESA-SIM` fake txn in grants), canned 78-score regulatory result, and missing `res.ok` checks (workforce, regulatory, grants). Validation page's offline evaluator is honestly labeled — kept

_Status: Phase 1 exit criteria met — persisted runs visible at `/api/v1/runs/:id`, resume-on-restart proven, workforce reads real run state. 25/25 tests, web tsc clean._

## Phase 2 — Consul Brain (memory)

Exit criteria: decisions/evals/standups already being written to sqlite flow through `brain.remember()` with provenance; `POST /api/v1/brain/search` returns cited results; two tenants' data provably cannot cross (test).

- [x] `memory_records` table (org_id + kind + content + provenance_json); `entities`/`relationships` deferred to the pgvector phase
- [ ] Ingest pipeline: Ingest→Classify→Extract→Validate→Store→Index (async, durable queue) — currently direct `remember()` writes, no pipeline stages
- [x] Retrieval: substring search scoped per-org + full provenance citations; FTS5/pgvector embeddings deferred
- [x] `org_id` scope on every record + tenant isolation test (beta's memories provably invisible to alpha)
- [x] Correction + deletion — `PUT /api/v1/brain/memories` upserts by (org, kind, sourceId) in place; `DELETE /api/v1/brain/memories/:id` tenant-scoped
- [x] Memory explorer page in web (`/dashboard/memory`) — search, kind badges, provenance (source/runId/actor), delete
- [ ] Eval dataset + `consul eval run` (retrieval relevance, temporal accuracy, isolation)

_Status: brain live — `POST /api/v1/brain/search` returns cited hits; runs, agent evals, standups, disbursements, and ADRs all auto-write memories via `brain.remember()`/`agent.invoke`. Tenant isolation + deletion tested. Remaining: pipeline stages, embeddings, correction upserts, explorer UI._

## Phase 3 — Governance & honest approvals

Exit criteria: a consequential action cannot execute without an authenticated principal's approval; the vault UI shows real lifecycle (Proposed→Authorized→Executing→Confirmed); D8 closed.

- [x] Real auth: user accounts + sessions — self-hosted (local-first): scrypt passwords, opaque Bearer tokens sha256-hashed at rest, `users`/`sessions` tables, bootstrap→ADMIN / register (ADMIN-only) / login / logout / me. Solo mode (0 users) stays open; accounts mode locks `/api/v1` mutations. Web auth wired: `/login` (sign-in + bootstrap) → session token in localStorage → `apiFetch` attaches it on all dashboard calls; `AuthGate` redirects anonymous principals to `/login` in accounts mode (solo stays open). Remaining: `/apply` public-form flow in accounts mode (currently needs a session — a public applicant token is future work)
- [x] RBAC enforcement on all `/api/v1/*` — `attachPrincipal` + `consulGuard`: reads need any session, mutations need MEMBER+, user management needs ADMIN; service API key = ADMIN-equivalent; bootstrap/login/logout/me/webhooks exempt
- [x] Vault: honest lifecycle — `APPROVED` → `AWAITING_EXECUTION` → `EXECUTING` → `CONFIRMED`. Ed25519 signer-key registry (`vault_signer_keys`; registered signers must produce a valid asymmetric signature, unregistered fall back to honest `HMAC` scheme — both recorded per-signature). Settlement is operator-attested via `/vault/:id/execute` + `/confirm` requiring externalRef + proof + attestedBy; `executionTransactionHash` stores the attested ref, never manufactured. `consul vault keygen|sign` CLI. Remaining: a real external-rail adapter (Stripe/bank/chain) implementing `SettlementAdapter.settle`, WebAuthn ceremonies in the web UI, and vault-page execute/confirm controls
- [x] Append-only `audit_events` with SHA-256 hash chain — vault signature/authorization and run-completion events chained `GENESIS → entry_n`; `GET /api/v1/audit` + `GET /api/v1/audit/verify` (tamper-detection tested); single-process append is atomic via sync sqlite writes. Remaining: multi-writer sequencing for a distributed backend
- [x] BYOK real key store — AES-256-GCM encrypted at rest (`byok_keys.encrypted_key`), master key from `CONSUL_MASTER_KEY` or generated `data/consul-master.key` (0600); provider loads persisted keys at boot so BYOK survives restarts; `getByokStatus` reports `configured` only when a usable key exists; `consul keys list|set|remove` CLI; `byok.set`/`byok.remove` chained into the audit ledger. D6 closed
- [x] Tool registry + permission tiers (§3 security model) enforced in runtime — `runtime/tool-registry.ts` maps task/tool kinds to READ < WRITE_LOCAL < EXTERNAL_READ < CONSEQUENTIAL < SANDBOX_ONLY; `RunSpec.policy.allowedTiers` is persisted (`runs.policy_json`) and checked at task dispatch before executor invocation; a denied task fails honestly with a `task.permission_denied` run event and downstream tasks are skipped; unregistered kinds default to WRITE_LOCAL (autonomous, logged); `GET /api/v1/tools` exposes the registry for inspection. Consequential kinds (`vault.sign`, disbursement rails) are proposal-only unless the run's policy was granted via approval (`policy.approvedVia`). Remaining: SANDBOX_ONLY executor isolation, EXTERNAL_READ domain allowlists

## Phase 4 — Modes & multi-agent

Exit criteria: Ask/Research/Plan/Execute modes selectable in UI; a two-agent research task runs with delegated tasks and cited output; co-founder runs on the runtime (not raw HTTP handlers).

- [x] Mode = `executionPolicy` preset + tool scope + prompt assembly; not new agents — `runtime/modes.ts` `MODE_PRESETS` (ask/research/plan/execute): each maps to a tier ceiling + prompt directives; `resolverRunSpec` carries `mode` + `policy` (persisted on `runs.mode`/`policy_json`); `execute` raises the ceiling to CONSEQUENTIAL only when `policy.approvedVia` carries a vault grant — the preset is a ceiling, approval is the authority; resolve route validates `mode`, `GET /api/v1/modes` exposes presets, workforce page has a mode selector
- [x] Supervisor/worker task board; handoff messages with correlation IDs — durable `delegations` table (delegation_id, parent run/task, child run, correlation_id `parent:task:child`, status); `ctx.delegate()` submits a child run with its policy **clamped to the parent's tier ceiling** (a worker can never exceed the supervisor's grant); `delegate.run` executor awaits the child and emits `delegate.handoff`/`delegate.result` events (visible in the SSE feed); `supervisor.collect` cites child outputs by runId; `POST /api/v1/orchestrator/delegate` runs a two-agent research task (supervisor → resolver worker → cited synthesis); `GET /api/v1/runs/:id/delegations` is the task-board surface
- [x] Streaming run events (SSE) → live UI execution graph — `GET /api/v1/runs/:id/events/stream` replays the durable `run_events` trail (?after= resumes), polls sqlite for new events, sends a `terminal` frame + closes on DONE/FAILED/CANCELLED, 15s heartbeat, 5min cap with `stream.timeout`+`resumeAfter`; workforce page attaches via `streamRunEvents` (fetch reader — EventSource can't carry the auth header) and renders a live event feed + status badge; runs still in-flight at the POST's wait window (202) drive the UI to terminal through the stream
- [x] Agent Studio v1: create/configure/test agents from templates (markdown frontmatter → contract) — `parseSkillFrontmatter`/`slugifySkillId`; `scanCustomSkills()` merges `.consul/skills/*.md` custom agents into `listSkills()` (builtin + custom registry); `POST /api/v1/orchestrator/skills` creates an agent (writes frontmatter+body markdown), `PUT` configures (existing), `POST /skills/:id/test` runs a real `AGENT_SKILL_TEST` run through the spine, `DELETE` removes custom agents (builtins are code-owned → 409); custom skills are immediately delegable via `resolver.execute_skill`

## Phase 5 — Business intelligence + venture surfaces

Exit criteria: venture pages (cap table, covenants, data room, grants, regulatory, investors) read from Brain + runtime, not seeded constants; a founder question produces a sourced decision record end-to-end (the Canada-vs-East-Africa scenario).

- [x] Venture domain store: `venture_entities` table (tenant-scoped, `source` provenance), seed-once hydration, `GET/PUT /api/v1/venture/*` — captable/covenants/dataroom/investors pages read from it
- [ ] Grants + regulatory pages: display data still seeded client-side (their POST actions already hit the API); move to `grant-program` / `regulatory-profile` domains
- [ ] Venture CRUD UI: edit/delete entities from the pages (currently GET + scenario-save only)
- [ ] Sourced decision record: founder question → Brain evidence + venture entities as citations → runtime analysis run → ADR-style decision record with citations (Canada-vs-East-Africa)
- [ ] Decision surface UI: list/inspect decision records + their citations
- [ ] verify-consul feature journeys for venture pages + decision flow

## Phase 6 — Deployment & ops

Exit criteria: `terraform apply` produces a running Consul on GCP; deploy smoke test passes; backup/restore documented; long-running work on worker service via Cloud Tasks.

- [ ] Cloud SQL (Postgres+pgvector) + migration runner
- [ ] Secret Manager wiring; CI deploy gate = ci green + smoke
- [ ] OpenTelemetry traces; SLOs for run latency + error rate
- [ ] Load test: 100 concurrent runs; memory eval regression gate in CI

## Cross-cutting gates (every phase)

- Tests: unit (node:test), integration (api contract), e2e (verify-consul journey per new surface), security (authz matrix test), recovery (kill-mid-run test)
- No PR merges without ci green + verify-consul feature file for any new user-visible route
- Docs updated in the same commit as the code they describe
