# Technical Architecture — Consul

As-built, verified against source (2026-11-30). "Target" sections describe the commercial-release architecture; deltas are flagged.

## System shape

```
apps/web (Next.js, App Router)  ──fetch──▶  apps/api (Express, node:sqlite)
   21 routes, cds-* design kit                  80 routes, index.ts hub
                                              │
                    ┌─────────┬───────────────┼──────────────┬───────────┐
                 agents/*   runtime/*       ai/*          db/         middleware/
                 17 modules  executors       provider.ts   sqlite.ts   auth.ts
                             local-backend  model-gateway             rate-limit.ts
                             sandbox/egress types.ts
```

## Verified subsystems

| Subsystem | Files | What it does | Maturity |
|---|---|---|---|
| **Approval vault** | `agents/vault.ts`, `agents/webauthn.ts` | Ed25519 signer keys, WebAuthn ceremonies, quorum sign-off (2-of-N), action lifecycle QUEUED→PARTIALLY_SIGNED→SIGNED→EXECUTING→CONFIRMED/SETTLED/REJECTED/EXPIRED, settlement-rail attestation holds | Strong — flagship differentiator |
| **Audit ledger** | `db/sqlite.ts` (`appendAuditEvent`, `verifyAuditChain`) | Hash-chained append-only event log, `/api/v1/audit/verify` verifies integrity | Strong |
| **Agent runtime** | `runtime/local-backend.ts`, `executors.ts`, `modes.ts` | Durable runs, task graph execution, FAILED/skip propagation, cancel endpoint | Functional, local-only |
| **LLM provider** | `ai/provider.ts` | claude/gemini/nvidia/simulation providers, BYOK persisted (AES-256-GCM, machine-local master key), token spend + cost telemetry | Functional; model routing = single provider switch, not per-agent |
| **Egress control** | `runtime/egress.ts` | Scoped fetch per adapter; undeclared hosts fail closed | Strong |
| **Settlement adapters** | `agents/settlement-adapters.ts`, `webhooks/stripe.ts` | Sandbox/stripe/mpesa-style rails, webhook receipts as attestation, signature-verified Stripe webhooks | Functional; sandbox-simulated paths labeled |
| **Auth** | `auth/auth.ts`, `middleware/auth.ts` | Session tokens or `CONSUL_API_KEY` (either accepted), bootstrap/register/login/logout, roles (ADMIN etc.), principal-bound signing | Functional; single-org (`orgId='local'`) |
| **Venture domain store** | `venture/` | Tenant-scoped entity store, 5 domains, seeds marked demo | Functional |
| **Memory ("Brain")** | `db` memories table, `/api/v1/brain/*` | PUT/DELETE/search memory records | Basic; not embedding-backed |
| **Orchestrator** | `orchestrator/orchestrator.ts` + agent modules | analyze-cohort, score, match-investors/mentors, simulate-captable, generate-dataroom, assess-regulatory, audit-covenants, verify-milestone, cofounder evaluate/standup/decisions, delegate, resolve, validate-discovery | Functional; LLM-backed when provider≠simulation |
| **Live updates** | `GET /api/v1/runs/:runId/events/stream` | SSE over durable event trail, `?after=` resume | Present; poll-based by design |

## Known architectural debts (verified)

1. **`index.ts` hub** — 80 routes in one file (~1400 lines). Needs module routers before multiplayer/commercial surface grows it further.
2. **Single tenancy** — `orgId` hardcodes `'local'`; no orgs/members/invites tables. Every "workspace" claim currently = one process one DB.
3. **No multiplayer** — no websockets, presence, comments, session sharing, or role-tiered session access. SSE is per-run read-only.
4. **No commercial surface** — no billing/subscription/entitlement/metering tables; Stripe usage is settlement-only; no onboarding, account deletion, or export endpoints.
5. **Secrets** — `VAULT_HMAC_SECRET` ephemeral-per-process default (warned); `consul-master.key` machine-local — fine for local-first, needs KMIP/KMS story for hosted mode.
6. **SQLite** — right for local-first; hosted mode needs Postgres or a per-tenant DB-file strategy. Write concurrency is already a constraint (single writer).
7. **Trust proxy** — `app.set('trust proxy')` unset; rate limiter keys on socket IP behind proxies.

## Target architecture (commercial release)

**Multi-tenancy**: `orgs`, `memberships (org_id,user_id,role)`, `invites` tables; `orgId` from principal, scoped everywhere (venture store already tenant-scoped — extend pattern). Roles: OWNER / ADMIN / APPROVER / CONTRIBUTOR / OBSERVER.

**Multiplayer sessions**: `sessions`, `session_members (role)`, `session_events` (durable), `comments (anchor)`, presence via SSE channel per session (extend the existing poll-based stream — add POSTing events + heartbeat roster). Handoff = session ownership transfer; interrupt = cancel endpoint already exists.

**Commercial**: `plans`, `subscriptions`, `usage_meters`, `entitlements` tables; Stripe Billing checkout+portal via existing webhook ingress (new event types); solo/team/studio tiers per differentiation-strategy.md.

**Deployment**: keep local-first mode; add hosted mode = one process per region + Postgres (or per-org sqlite files under object storage — decide at Phase 5). Bind localhost by default (done); hosted mode needs TLS + `trust proxy`.

## ADR candidates (draft in Phase 3)
- ADR-001: SQLite-per-tenant vs Postgres for hosted multi-tenancy
- ADR-002: SSE+poll vs WebSocket for presence
- ADR-003: session event sourcing (reuse audit-ledger pattern) vs CRUD comments
