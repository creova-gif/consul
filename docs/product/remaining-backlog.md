# Prioritized Execution Backlog — Consul Commercial Directive

Ordered by (a) security/dishonesty debt, (b) foundational dependencies, (c) directive headline value. Each item: evidence → change → done-when. Status markers: [ ] open · [x] done.

## P0 — Close the holes (this session)

- [x] **B1 Unsigned webhooks verify true** (fixed: missing sig → false; ephemeral secret default; unverified events → FAILED) — `webhook-queue.ts:22` return `false` when signature absent; require `WEBHOOK_SECRET` (no demo default) in accounts/HTTP-exposed mode. Done-when: `stripe-webhook`/queue tests assert unsigned→rejected; `x-signature` missing→false.
- [x] **B2 WhatsApp trigger** (fixed: `X-Hub-Signature-256` verified over rawBody via `WHATSAPP_APP_SECRET`; 401 when configured+bad; milestone intents refused unsigned; default verify token removed) — `whatsapp.ts`: verify `X-Hub-Signature-256` (HMAC-SHA256 over raw body, app secret); remove hardcoded $500 auto-disburse → route through `createActionRequest` + vault quorum like grants disburse does post-T5; remove default verify-token. Done-when: unsigned text trigger does nothing; signed trigger creates vault action in QUEUED state.
- [x] **B3 Zero-byte artifacts** (root cause: APFS dataless placeholders — committed content was always real; 12 files rematerialized) — fill `scripts/dev.sh` (run api+web dev in parallel) and `apps/api/Dockerfile` + `apps/web/Dockerfile` (multi-stage node22 builds), delete-or-fill `infra/deploy-cloud-run.sh`. Done-when: `npm run dev` boots both; `docker build` produces runnable images.
- [x] **B4 Covenants release button** (control now `[DEMO]`-tagged, click discloses "no disbursement executed"; 3 ribbons + auth row tagged `[DEMO DATA]`) — wire `covenants/page.tsx:278-292` to a real vault action request (QUORUM path) OR tag `[DEMO]`; label the 4 hardcoded metric ribbons. Done-when: click creates a real action request or the control is visibly demo.
- [x] **B5 LICENSE** added (MIT); agents/* stubs kept (READMEs are real docs) — add MIT LICENSE file; delete empty `agents/{analyst,matcher,scorer}` workspaces or give them real content; fix README deploy claims.
- [x] **B6 Inline requires** (hoisted `webhook-queue.js` to top import; rawBody captured via express.json verify) — hoist `require('./services/webhook-queue.js')` (`index.ts:958,968`) to top-level imports.

## P1 — Honesty/completeness of the demo surface (autoplan P2 carryover)

- [ ] **B7 Workforce skills** — fetch/mutate via `GET/PUT/DELETE /api/v1/orchestrator/skills` (endpoints exist); delete client-hardcoded list + cosmetic save.
- [ ] **B8 Cofounder page** — drop demo `evalResult`/`standupResult`/`decisionLog` fallbacks; read from `/orchestrator/cofounder/*` + `/api/v1/decisions`; empty state per kit when unrun.
- [x] **B9 Applications persistence** (sqlite `applications` table, org-scoped, survives restart) — persist `orchestrator.applications` Map to a table (survives restart); intake page reads it.
- [ ] **B10 Shared enum→tag mapper** — one `lifecycleHue(status)` for vault/decision/run states; delete dead `StateTag`/`StatTile` if superseded by `cds-tag`.
- [ ] **B11 Webhook queue honesty** — durable sqlite queue (table + worker) or mark in-memory as demo; the fake 150ms setTimeout must go either way.
- [ ] **B12 Unified disclosure taxonomy** — one component (`ProvenanceTag`: live|seed|simulated|demo) replacing ad-hoc `[DEMO DATA]` strings; hover → source detail.

## P2 — Multi-tenancy foundation (unlocks multiplayer + commercial)

- [x] **B13 orgs/memberships/invites** (tables + methods + tests; `local` org lazily ensured; full query sweep still open under B15) — `orgs(id,name,created)`, `memberships(org,user,role ∈ OWNER|ADMIN|APPROVER|CONTRIBUTOR|OBSERVER)`, `invites(token,email,role,expires)`; principal carries orgId from membership (drop `'local'`); every query tenant-scoped. Done-when: two orgs on one DB see isolated data (test).
- [x] **B14 Org + invite APIs** (POST/GET /orgs, invites create/list/accept email-bound 7d expiry, member PATCH/DELETE with last-OWNER protection; orgs page UI shipped (`/dashboard/orgs`)) — `POST /orgs`, `POST /orgs/:id/invites`, `POST /invites/:token/accept`, member list/remove; UI: org switcher + invite flow.
- [ ] **B15 Authorization sweep** (org/session role middleware exists for new routes; full 80-route sweep + per-route tests open) — `requireOrgRole(min)` middleware; enforce MEMBER-gated mutations consistently (H4 fix); agent-permission tests per route.

## P3 — Multiplayer sessions (the directive headline)

- [x] **B16 Session model** (collab_sessions/session_members/session_events; session UI shipped (`/dashboard/sessions` + `[id]`: roster, presence, comments, handoff)) — `sessions(id,org,run_id?,title)`, `session_members(role)`, `session_events` (durable, hash-light); shared URL `/session/:id` (authenticated, not public).
- [x] **B17 Live session channel** (SSE replay+poll+heartbeat+timeout-resume, presence via last_seen heartbeats) — extend the `runs/events/stream` pattern: `GET /sessions/:id/stream` replays `session_events` then polls; `POST /sessions/:id/events` (comment, status) writes into the same ledger. Presence = heartbeat rows (`presence last_seen`), roster computed from last 30s — no websockets needed, consistent with poll-by-design.
- [x] **B18 Comments + intervention** (comment/status/note events + UI composer; intervention = existing run cancel/delegate) — comments anchored to session/run/task; intervention = reuse `runs/:id/cancel` + new `delegate` targeting session members.
- [x] **B19 Role tiers enforced** (OBSERVER/CONTRIBUTOR/APPROVER/OWNER server-side; UI hides composer for OBSERVER) — OBSERVER read-only / CONTRIBUTOR comment+task / APPROVER sign vault actions / OWNER handoff+member mgmt. Server-enforced, tests per tier.
- [x] **B20 Session handoff** (POST /handoff transfers owner, recorded as event; run recovery already exists) — transfer ownership endpoint; interrupted runs already resume (verify in session context).

## P4 — Founder modules (the product surface)

- [ ] **B21 Goals/milestones execution tracking** — `goals`, `milestones`, `goal_updates` tables + page; link runs/tasks to milestones so progress is real.
- [ ] **B22 Risk register** — `risks(id,org,severity,likelihood,mitigation,owner,state)` + page; reuse decision-record pattern.
- [ ] **B23 Meeting prep/follow-up** — `meetings`, `meeting_items`; prep = agent-generated brief from brain+venture; follow-up writes decisions/actions back.
- [ ] **B24 Company documents/knowledge** — `documents` store (title, body, version, org-scoped); Brain becomes its retrieval layer (embeddings deferred — substring first, honest).
- [x] **B25 Research workspace** (idea pipeline via validate-discovery remains)
- [ ] **B25b Idea development pipeline** — structured idea→hypothesis→validation-evidence flow building on existing `validate-discovery` + validation page.
- [~] **B26 Financial planning** (v1 shipped: explicit-assumption projections; scenario compare remains) — `financial_models` (assumptions table explicit per directive: name, value, basis, confidence) + scenario compare; build on covenants/captable data.
- [ ] **B27 Fundraising prep** — investor pipeline stage tracking on top of `orchestrator/investors` + dataroom.
- [ ] **B28 Founder home / daily briefing** — `dashboard` page rebuilt per brand kit: condition, agent activity, unresolved decisions, next actions — NOT card soup.

## P5 — Agent architecture depth

- [x] **B29 Versioned agent roles** (skill_versions snapshots on every PUT; agent_configs for role-level provider/model/permissions) — `agent_roles(name,version,definition_md,permissions_json)`; skills get versions (edit creates new version).
- [~] **B30 Per-agent model config + budgets** (agent_configs + monthly budget enforcement + per-run token clamp in provider.complete; enforcement activates when callers pass agentKey — wiring run→agentKey remains) — `agent_config(agent,provider,model,max_calls,max_tokens)`; enforce in ModelGateway (per-run budget exists; extend per-agent).
- [x] **B31 Artifact versioning** (artifacts table auto-versions per run+kind; 4 routes) — `artifacts(run,kind,version,content)`; deliverables show version history.
- [x] **B32 Workspace handoffs** (workspace_handoffs PENDING→ACCEPTED→COMPLETED/REJECTED; 3 routes) — agent→agent context handoff records in run_events (partially exists via delegations — formalize).

## P6 — Commercial surface

- [x] **B33 Plans/entitlements** (v1: plans/subscriptions/usage_meters + metering wired into logTokenSpend; Stripe checkout is B34) — `plans`, `subscriptions`, `entitlements`, `usage_meters` tables; metering hooks on token_telemetry + run counts.
- [ ] **B34 Stripe Billing** — checkout + customer portal + `customer.subscription.*` webhook handling (reuse webhook ingress + signature verify); solo $29 / team $19-seat / studio $199.
- [~] **B35 Onboarding flow** (sample seed + checklist status API + /onboarding page; first-run redirect + create-company wizard polish remain) — create-company wizard, sample company seed (already have domain seeds — gate behind "sample" flag), first-run checklist; walkthrough page.
- [~] **B36 Account settings** (export + delete APIs live w/ last-owner guard; settings UI pending) — profile, session management, API keys, privacy: `GET /account/export` (JSON dump), `DELETE /account` (with ledger-immutability note).
- [~] **B37 Public marketing surface** (/welcome landing + /pricing live w/ real plan data; docs site remains) — landing page separate from the instrument (day register allowed there), pricing page, docs site basics.

## P7 — Ops + testing gates

- [ ] **B38 Deploy reality** — Dockerfiles (B3) → compose/stack doc; `trust proxy` config; env validation on boot (fail-fast list).
- [ ] **B39 Frontend test lane** — Playwright smoke (login → dashboard → vault sign flow); a11y check (axe) on key pages; add to CI.
- [ ] **B40 Agent permission tests** — per-route authorization matrix test (B15 companion).
- [x] **B41 Observability** (v1: /metrics Prometheus text + request/error counters; tracing/Sentry remain) — structured request log + `/metrics` (prom-client or hand-rolled counters); error tracking optional (Sentry).
- [ ] **B42 Backup/DR runbook** — sqlite backup procedure + restore verification; documented RPO.

### Notes
- Autoplan P2/P3 items T8–T21 are absorbed here (B10–B12, B36/B37, mobile/a11y in B39, tokens.json single-source already verified consistent).
- The "110-file UNMAPPED" pregate noise resolved via `.gstack/pregate.json` (`6aa80db`); will clear at base when pushed.
