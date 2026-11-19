# Consul — System Architecture (v1, implementation-ready)

Status: PROPOSED · Supersedes: `docs/DESIGN.md` app-shell notes (UI only) · Baseline: `docs/audits/CONSUL_BASELINE_AUDIT.md` @ `22bc278`

Scope: what gets built from Phase 0 forward, with the boundaries between subsystems and the decisions already made. Every section names the code that exists today and the code it becomes — nothing here assumes a greenfield.

## 0. Non-negotiable invariants

1. **No simulated success in production paths.** Simulated/dry-run outputs are labeled `simulation` in the response envelope; the UI renders them with a distinct badge. Silent fallback to canned data is a defect (see audit D5).
2. **Authorization ≠ execution.** Every consequential action moves through `PROPOSED → AUTHORIZED → EXECUTING → CONFIRMED | FAILED | RECONCILED`. A signature authorizes; only a verified external outcome confirms.
3. **Tenant isolation is structural, not a filter flag.** Every table carrying user data has `org_id` in the primary key path; queries are scoped by a middleware-injected context, never by caller-supplied fields.
4. **Markdown remains the sovereignty layer.** `agents/*.md` are the human-readable control plane — versioned, diffable, inspectable. They are inputs to the runtime, not the runtime.
5. **Local-first.** Everything must work on `localhost` with zero cloud config (simulation provider, sqlite). Cloud services are optional scale/durability upgrades selected by config, not code paths.

## 1. Layer map

```
┌─────────────────────────────────────────────────────────────┐
│ A. SURFACES                                                  │
│   apps/web (Next 14)   bin/consul (CLI)   /api/v1 (REST)    │
│   └─ all surfaces call the same services — no per-surface   │
│      mock implementations                                    │
├─────────────────────────────────────────────────────────────┤
│ B. EXECUTION                                                 │
│   OrchestratorService ──► AgentRuntime (tasks, checkpoints, │
│   retries, cancellation, streaming)                          │
│   AgentContract: identity/role/tools/memory-scope/budget/    │
│   policy — one type, all agents                              │
├─────────────────────────────────────────────────────────────┤
│ C. INTELLIGENCE                                              │
│   ModelGateway (provider adapters, routing, budgets,        │
│   fallbacks)   │   Consul Brain (memory ingest→retrieve→cite)│
├─────────────────────────────────────────────────────────────┤
│ D. TOOLS                                                     │
│   ToolRegistry: schema'd tools, permission tiers,           │
│   side-effect classes, rate limits, audit                    │
├─────────────────────────────────────────────────────────────┤
│ E. GOVERNANCE                                                │
│   AuthN/Z + tenants   ApprovalVault (persisted, honest      │
│   lifecycle)   AuditLog (append-only)   TokenTelemetry      │
├─────────────────────────────────────────────────────────────┤
│ F. DATA                                                      │
│   PostgreSQL + pgvector (prod) │ sqlite (local dev) │       │
│   object store (GCS/local fs) │ durable queue (pg-based)    │
└─────────────────────────────────────────────────────────────┘
```

## 2. Subsystem boundaries (what talks to what)

| Producer | Consumer | Contract |
|---|---|---|
| web / CLI | API | REST `/api/v1/*`, Bearer auth, JSON envelopes `{ok, data, simulated?, error?}` |
| API routes | Execution layer | `runtime.submit(task) → runId`; streaming via `run.events()` |
| Execution layer | Agent code | `AgentContract` — one interface all agents implement (see §4) |
| Execution layer | ToolRegistry | tool calls are *mediated*: runtime checks permission tier + side-effect class before invoking |
| Execution layer | Brain | scoped `brain.retrieve(query, scope)` / `brain.remember(record)` — never raw DB access |
| Agents | ModelGateway | `gateway.complete(messages, routeHint)` — agents never hold provider keys |
| Everything consequential | AuditLog | `audit.record(event)` — append-only, hash-chained (Phase 3) |

Hard rule: **no cross-layer imports below the producer's own layer.** `apps/web` never imports `agents/*` internals; agents never import Express types; the runtime never imports Next.

## 3. ADRs (decided, with the rejected options recorded)

### ADR-01 — Execution runtime: native lightweight orchestrator, not Temporal/LangGraph (yet)

**Decision.** Build a native `AgentRuntime` in `apps/api` (~1.5k LoC target): persistent task table, checkpoint-on-boundary, bounded retries, cancellation flag, event stream. Wrap the existing `orchestratorService` inside it rather than replacing.

**Why not Temporal.** Heavyweight: requires a Temporal server (or cloud) for every local dev install — violates local-first. Its real value (durable timers, activity retries across process crashes) matters in Phase 5+ for long-running autonomous mode; design `AgentRuntime` behind an interface (`ExecutionBackend`) so a `TemporalBackend` can replace it without touching agents.

**Why not LangGraph.** Python-first; the TS port is thinner and we'd inherit a graph DSL for problems we don't yet have. Our decompositions today are DAGs of ≤10 nodes — a table-driven executor is simpler and inspectable.

**Consequences.** We own checkpoint/retry semantics (mitigated by keeping the state machine small and exhaustively typed). The `ExecutionBackend` interface is the escape hatch — switching later touches one file.

### ADR-02 — Data: PostgreSQL + pgvector as system of record; sqlite stays the local-dev path

**Decision.** `ConsulDatabase` becomes an interface with two implementations: `SqliteStore` (exists today, `node:sqlite`) and `PostgresStore` (Phase 2, `pg` + migration files). Vector search: `pgvector` extension in PG; local sqlite uses `sqlite-vec` or falls back to FTS5+keyword scoring — retrieval quality differs by backend and is declared in `/health`.

**Why not a dedicated vector DB (Qdrant/Pinecone/etc.).** Another service to run, backup, and secure for a workload that starts at <1M memories. pgvector HNSW covers that easily. Revisit only if recall evals show pgvector as the measured bottleneck.

**Consequences.** All new tables get `org_id TEXT NOT NULL` + `created_at` + `updated_at`; migrations numbered sequentially; `data/consul.db` remains the zero-config dev path.

### ADR-03 — Model gateway: keep provider.ts shape, add routing+budget policy in front

**Decision.** `ai/provider.ts` keeps its adapter pattern (nvidia/gemini/claude/simulation) but agents stop calling it directly — they call `ModelGateway.complete(req)` which enforces: task→model routing table, per-run token budgets, fallback chain (`nvidia → gemini → simulation`), cost estimation before dispatch, structured-output validation via zod.

**Consequences.** `runtimeKeys` memory-only behavior is acceptable for now but the BYOK story gets an honest key store in Phase 3 (OS keychain or encrypted-at-rest column — see SECURITY_MODEL).

### ADR-04 — Identity: single-user-first, org-shaped schema

**Decision.** Phase 1-2 ships with `local` user + `default` org — but *every* table, token claim, and audit record carries `org_id`/`user_id` from day one. Auth upgrades (Clerk-style JWT or self-hosted OIDC — decided at Phase 3 start) then don't require a data-model migration, only a middleware swap behind `requireAuth`.

**Consequences.** The current `CONSUL_API_KEY` bearer stays as the machine-to-API auth (scripts, CLI); interactive users get session/JWT later. Webhooks keep provider-native verification (Meta HMAC signature) — never the API key.

### ADR-05 — Deployment: Cloud Run for stateless surfaces; long-running work goes to Cloud Tasks + worker service, not Cloud Run request lifetime

**Decision.** `apps/api` deploys to Cloud Run (existing `infra/` terraform). Anything that can outlive a 60-min request — autonomous mode, scheduled workflows — runs in a separate `worker` Cloud Run service fed by Cloud Tasks/PubSub, with the same `AgentRuntime` code but `worker` entrypoint.

**Why not Cloud Run for everything.** Cloud Run kills instances between requests; an "autonomous agent" that only runs during HTTP requests isn't autonomous. The runtime's checkpoint/resume design makes the split cheap.

### ADR-06 — Transport: HTTP/1.1 in-process; h2/h3 belongs to a terminating edge, not the API

**Decision.** `apps/api` serves plain HTTP/1.1 (Express/`node:http`). HTTP/2 and HTTP/3 are an **edge-termination concern**: when Consul is fronted by a real proxy (Caddy, Cloudflare Tunnel, nginx-quic, Cloud Run's own edge), that terminator serves h2+h3 and translates to h1 behind it. The API never speaks QUIC.

**Why not h3 in-process.** Node has no stable QUIC server (`node:quic` never landed; Express/`node:http`/`node:http2` cannot emit h3). Doing it anyway means a foreign-language QUIC sidecar — wrong complexity for a local-first product. And the payoff profile is inverted: h3's real wins (no TCP head-of-line blocking, 0-RTT resumption, connection migration) target lossy/mobile WAN links — on localhost there is ~zero benefit.

**The actual transport constraint is h1's connection cap.** Browsers allow ~6 concurrent h1 connections per origin; each open SSE stream (`GET /runs/:id/events/stream`) holds one. Mitigations are already in the contract: streams close on `terminal`, a 5-min lifetime cap returns `resumeAfter` for clean reconnect, and the client attaches one stream per run view. A packaged TLS mode would get h2 multiplexing "for free" at the terminator — no API change needed.

**SSE is transport-agnostic** (a chunked body works identically on h1/h2/h3) provided intermediaries don't buffer it. The response therefore sets `Cache-Control: no-cache, no-transform` (prevents compression/transform buffering at real edges), `X-Accel-Buffering: no`, and a 15s heartbeat so idle-stream timeouts don't fire.

**`Alt-Svc` is the terminator's claim, not ours.** The API must not advertise `Alt-Svc: h3` until a proxy actually serves it — advertising an unsupported capability is the kind of fabricated claim this codebase deletes on sight.

## 4. The AgentContract (the spine everything hangs on)

```ts
interface AgentContract {
  id: string;                 // stable, versioned: "resolver@3"
  role: AgentRole;            // enum: ANALYST | RESOLVER | COFOUNDER | ...
  capabilities: string[];     // free-form but declared
  tools: ToolRef[];           // what it MAY invoke — runtime enforces
  memoryScopes: MemoryScope[];// which brain partitions it can read/write
  modelPolicy: ModelPolicy;   // preferred model, max tokens/run, fallbacks
  executionPolicy: {
    autonomy: 'ASK' | 'PLAN' | 'EXECUTE' | 'AUTONOMOUS';
    requiresApprovalAbove: 'LOW' | 'MEDIUM' | 'HIGH';
    timeoutMs: number;
    maxRetries: number;
  };
  budget: { maxTokensPerRun: number; maxCostUsdPerDay: number };
  version: string;
  health(): AgentHealth;
}
```

Existing `agents/*.ts` classes (resolver, cofounder, vault, scorer, matcher…) get wrapped in this contract during Phase 1 — the wrap keeps their domain logic, adds identity/limits/policy. The `agents/*.md` workforce skills become `AgentContract` instances generated from frontmatter + section parsing.

## 5. What "an agent run" means (honest definition)

A run is a **persisted row**, not a console print:

```
run → tasks[] → steps[] → (tool calls | model calls | waits | approvals)
      └─ status machine: QUEUED→RUNNING→{WAITING_APPROVAL|RETRYING}→{DONE|FAILED|CANCELLED}
      └─ every transition writes a row + emits an event
      └─ checkpoint = serialized task state at each boundary
      └─ kill the process mid-run → resume from last checkpoint, no duplicate side effects
        (idempotency keys on all side-effecting tools)
```

The current `orchestratorService.resolve()` becomes `run#1` of this system: its decomposition plan becomes tasks; its "dispatched markdown skills" become agent steps — but the output records *what was planned and what each step produced*, not a fabricated "executed" claim.

## 6. Interfaces that freeze in Phase 1

These get written first and change slowly:

- `ExecutionBackend` (submit/cancel/events/status) — ADR-01 escape hatch
- `AgentContract` — §4
- `MemoryRecord` + `Brain.retrieve/remember` — see CONSUL_BRAIN_DESIGN.md
- `ToolDescriptor` (schema, permission tier, side-effect class) — see CONSUL_SECURITY_MODEL.md
- Response envelope `{ok, data, simulated, error}` — API-wide

## 7. Explicitly out of scope (to prevent drift)

- Multi-region deployment, Kubernetes, service mesh
- Real payments/disbursement integrations (vault authorizes; rails are a later phase and only behind verified webhooks)
- Plugin marketplace / public SDK before the contract stabilizes
- Voice interface
