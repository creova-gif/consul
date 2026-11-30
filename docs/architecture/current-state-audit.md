# Current-State Audit — Consul

Phase 0 evidence collection · 2026-11-30 · branch `master` @ `6aa80db`
Method: full read-only source inventory (all routes, all pages, all tables), live lane runs, Paper brand-kit comparison. Every claim verified against source; prior autoplan P1 remediation (`f599f95`) already landed.

## Verdict

A genuinely well-built **single-tenant, local-first demo product** — real plumbing (durable runtime, hash-chained audit, dual-signature vault, BYOK encryption, SSE) wrapped around a mostly-honest simulation surface. **Not commercially ready**: no billing, no org model, no multiplayer, empty deploy artifacts, and two unauthenticated security holes.

## Maturity baseline

| Dimension | Score | Evidence |
|---|---|---|
| Functional | ALPHA | 80 API routes live; ~60% of UI backed by real data; durable runs resume on boot |
| Design | BETA | Governed CDS kit implemented faithfully (tokens, fonts, hue contract); 21 routes; no mobile/a11y pass |
| Security | ALPHA | Vault/WebAuthn real; but unsigned-webhook bypass + unauthenticated WhatsApp trigger (below) |
| Ops | PRE-ALPHA | Dockerfiles/deploy/dev.sh are zero-byte; no metrics/logging pipeline; in-memory rate limit + webhook queue |
| Commercial | NONE | No billing/orgs/invites/onboarding/export/deletion/terms |

## Verified strengths (preserve)

- **Vault** — Ed25519 keys, WebAuthn ceremonies, amount-tiered quorums, PARTIALLY_SIGNED fail-closed, settlement attestation holds (`agents/vault.ts`, `webauthn.ts`)
- **Audit ledger** — hash-chained, `/api/v1/audit/verify` recomputes (`sqlite.ts:807-859`)
- **Runtime** — durable runs/tasks/events/delegations, orphan-resume on boot, SSE replay+`?after=` resume (`index.ts:596-658`)
- **BYOK** — AES-256-GCM under `consul-master.key` (0600), plaintext never leaves API (`byok/keystore.ts`)
- **Auth** — scrypt passwords, sha256 session digests, 7-day TTL, timing-safe API key compare (`auth/auth.ts`, `middleware/auth.ts`)
- **Tooling tiers** — READ < WRITE_LOCAL < EXTERNAL_READ < CONSEQUENTIAL < SANDBOX_ONLY; `node --permission`+vm sandbox; 50-call/run model budget
- **Honesty infrastructure** — `RunRow.simulated`, `[DEMO DATA]`/`[SIMULATED]` tags, `source:'seed'` provenance, `DEMO-` prefixes (landed in `f599f95`)

## Critical findings (new, verified)

| # | Finding | Evidence |
|---|---|---|
| C1 | **Unsigned webhooks verify as `true`** — `if (!signatureHeader) return true` | `services/webhook-queue.ts:22`; `WEBHOOK_SECRET` defaults to `'consul_webhook_secret_key_demo'` (:17) |
| C2 | **Unauthenticated remote trigger into agent pipeline** — WhatsApp handler never verifies `X-Hub-Signature-256`; message text "MILESTONE/PROOF/DISBURSE" fires `verifyAndDisburseMilestone` (hardcoded $500) and spends LLM tokens | `webhooks/whatsapp.ts:34,82-101`; `verifyToken` default `'founderos_verify_token_2026'` (:18) |
| C3 | ~~Zero-byte deploy artifacts~~ **CORRECTED** — files were APFS dataless placeholders (size via fstat, reads failed); committed content is real (working dev.sh, multi-stage Dockerfiles, Cloud Run script). All 12 rematerialized via `git checkout` | resolved |

## High findings

| # | Finding | Evidence |
|---|---|---|
| H1 | Covenants "Authorize & Release Tranche 2 ($10,000)" button is pure local state — claims an M-Pesa escrow release that never happens, **no `[DEMO]` tag** on the control; 4 hardcoded metric ribbons unlabeled | `covenants/page.tsx:278-292` |
| H2 | Workforce skill editor Save is cosmetic; skills list hardcoded client-side despite working `GET/PUT /api/v1/orchestrator/skills` | `workforce/page.tsx:66-167,175-178` |
| Cofounder page ships demo `evalResult`/`standupResult`/`decisionLog` as initial state — real endpoints exist but fallbacks render regardless | `cofounder/page.tsx:37-91,94+` |
| H3 | `applications` is an in-memory Map — scored intake vanishes on restart | `orchestrator.ts:23` |
| H4 | Auth mounts uneven: `/venture`, `/decisions`, `/tools`, `/modes`, `/webhooks/ingest` guarded by `consulGuard` only — in solo mode fully open; in accounts mode any principal mutates MEMBER-gated | `index.ts:72-77` |
| H5 | Webhook queue in-memory, 100-cap, fake 150ms `setTimeout` "processing" | `services/webhook-queue.ts:53-61` |
| H6 | LICENSE declared (MIT) absent on disk; `agents/*` workspaces are zero-byte stubs; README oversells deploys | `package.json:38`, `agents/{analyst,matcher,scorer}/` |

## Functional gaps vs directive (all confirmed absent)

- **Multiplayer**: no websockets, presence, comments, shared sessions, session handoffs, role-tiered access (observer/contributor/approver/owner). SSE is per-run read-only.
- **Multi-tenancy**: `org_id` columns exist but every write hardcodes `'local'`; no orgs/memberships/invites.
- **Commercial**: no plans/subscriptions/metering/entitlements/checkout; Stripe exists only as settlement rail; no onboarding, export, deletion, terms/privacy.
- **Founder modules missing**: goals/milestones execution tracking, risk register, meeting prep/follow-up, company documents/knowledge library, idea-development pipeline (validation page exists but thin).
- **Agent gaps**: no per-agent model config, no skill registry versioning (skills editable via API but no versions), no execution budgets per agent, no artifact versioning.
- **Tests**: 94 API tests solid; zero frontend/browser tests; no a11y/visual/perf lanes.

## Stale/incorrect

- `venture/service.ts:172` docstring claims re-seed on empty relist — code prevents it.
- Inline `require()` in route handlers (`index.ts:958,968`) — violates repo no-inline-imports rule.
- Sidebar `provider: simulation` — correct disclosure; keep.

## Phase-0 conclusion

The directive's mandate is achievable: the hard differentiating infrastructure (vault, ledger, runtime, BYOK, egress, tool tiers) is real and tested. The work is: (1) close two security holes, (2) finish honesty/completeness on the demo surface, (3) build multi-tenancy + multiplayer sessions, (4) build the commercial surface, (5) fill deploy/ops reality, (6) expand founder modules. Prioritized execution order in `docs/product/remaining-backlog.md`.
