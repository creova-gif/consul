# Consul — Implementation Roadmap

Status: ACTIVE · Each phase ships a **working vertical slice**, not a layer of scaffolding. Phase 0 already landed (`22bc278`).

## Phase 0 — Baseline & stabilization ✅ DONE (2026-11-18)

Audit + verify-consul skill + hardcoded-secret removal + auth middleware + vault persistence + fetch-bug fix + honest error states + wired tests + CI. See audit §7.

## Phase 1 — Execution spine (the next tranche)

Exit criteria: a `POST /api/v1/orchestrator/resolve` creates a **persisted run** visible at `/api/v1/runs/:id` with live status; killing the API mid-run and restarting resumes it; the workforce page reads real run state.

- [x] `runs`, `run_tasks`, `run_events` tables in sqlite (steps realized as the durable event trail; PG migration deferred to the Phase 4 data-model work)
- [x] `ExecutionBackend` interface + `LocalBackend` (in-process, checkpointed, `resumeOrphans` on boot — proven by restart test)
- [x] `AgentContract` type + resolver wrapped as `decompose → execute_skill × N → aggregate` run; all orchestrator agent routes (scorer, mentor/investor matchers, analyst, escrow, cofounder evaluate/standup) now run through `agent.invoke` tasks via `runAgentSync` — every call returns a `runId`
- [ ] `ModelGateway` in front of `provider.ts` (budgets, fallback chain, zod-validated structured output)
- [x] Rate limiting — in-memory fixed-window limiter on `/api/v1` (`CONSUL_RATE_LIMIT_PER_MINUTE`, default 120; shared store needed for multi-instance)
- [ ] Workforce page renders run timeline via `GET /api/v1/runs/:id/events` (endpoint shipped; UI not wired)
- [ ] Sweep remaining silent fallbacks in `apps/web/**`

_Status: spine landed and verified (run persists across restart; 24/24 tests; score route produces a durable `agent.scoreApplication` run). Remaining: ModelGateway, workforce run-timeline UI, silent-fallback sweep._

## Phase 2 — Consul Brain (memory)

Exit criteria: decisions/evals/standups already being written to sqlite flow through `brain.remember()` with provenance; `POST /api/v1/brain/search` returns cited results; two tenants' data provably cannot cross (test).

- [ ] `memory_records`, `entities`, `relationships`, `provenance` tables
- [ ] Ingest pipeline: Ingest→Classify→Extract→Validate→Store→Index (async, durable queue)
- [ ] Retrieval: keyword (FTS5/pg) + embedding (pgvector or local fallback) + citations
- [ ] `org_id`/`user_id`/`agent_id`/`project_id` scopes on every record
- [ ] Correction + deletion endpoints (explicit > inferred; deletions propagate to indexes)
- [ ] Memory explorer page in web (why-remembered + access-scopes view)
- [ ] Eval dataset + `consul eval run` (retrieval relevance, temporal accuracy, isolation)

## Phase 3 — Governance & honest approvals

Exit criteria: a consequential action cannot execute without an authenticated principal's approval; the vault UI shows real lifecycle (Proposed→Authorized→Executing→Confirmed); D8 closed.

- [ ] Real auth: user accounts + sessions (choose: self-hosted JWT vs managed — ADR at phase start)
- [ ] RBAC enforcement on all `/api/v1/*`
- [ ] Vault: asymmetric signatures or WebAuthn assertions; `Executed Tx` only written at CONFIRMED with external proof
- [ ] Append-only `audit_events` with hash chain
- [ ] BYOK real key store (encrypted column or OS keychain) + `consul keys` CLI
- [ ] Tool registry + permission tiers (§3 security model) enforced in runtime

## Phase 4 — Modes & multi-agent

Exit criteria: Ask/Research/Plan/Execute modes selectable in UI; a two-agent research task runs with delegated tasks and cited output; co-founder runs on the runtime (not raw HTTP handlers).

- [ ] Mode = `executionPolicy` preset + tool scope + prompt assembly; not new agents
- [ ] Supervisor/worker task board; handoff messages with correlation IDs
- [ ] Streaming run events (SSE) → live UI execution graph
- [ ] Agent Studio v1: create/configure/test agents from templates (markdown frontmatter → contract)

## Phase 5 — Business intelligence + venture surfaces

Exit criteria: venture pages (cap table, covenants, data room, grants, regulatory, investors) read from Brain + runtime, not seeded constants; a founder question produces a sourced decision record end-to-end (the Canada-vs-East-Africa scenario).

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
