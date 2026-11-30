# Security & Privacy Assessment — Consul

Scope: current tree, 2026-11-30. Verified claims cite mechanism; unverified items are marked.

## Current posture — verified strengths

| Control | Implementation | Assessment |
|---|---|---|
| Action authorization | Ed25519 signer keys + WebAuthn ceremonies; signatures bound to session principal (not client-supplied identity) | Strong — phishing-resistant approval path |
| Quorum | Amount-tiered 1-of-N / 2-of-N sign-off; PARTIALLY_SIGNED blocks execute | Correct fail-closed design |
| Settlement attestation | Disbursement rails hold EXECUTING until external attestation (webhook receipt); Stripe webhook signature verified (HMAC, timestamp tolerance) | Real defense vs forged receipts |
| Secrets at rest | BYOK provider keys AES-256-GCM under machine-local `consul-master.key` | Adequate local-first; needs rotation + KMS story for hosted |
| Egress | Scoped fetch per adapter; undeclared hosts throw | Good containment primitive |
| Audit | Hash-chained append-only ledger + `/audit/verify` | Tamper-evidence present |
| Rate limiting | `middleware/rate-limit.ts` on auth + API routes | Present; keyed on IP (see gaps) |
| Injection | Parameterized sqlite statements (spot-checked); demo `innerHTML` XSS sink removed Nov 30 | Reduced after remediation |

## Gaps — verified

1. **No multi-tenant isolation boundary.** `orgId='local'` globally; any authenticated principal reads the whole DB. Adding orgs requires tenant-scope enforcement on every query — a security project, not a feature flag.
2. **WebAuthn in-memory challenge store.** `webauthnChallenges: new Map()` in the db fallback layer — challenges die on restart and don't survive multi-process. Move to DB before hosted mode.
3. **Ephemeral `VAULT_HMAC_SECRET` default.** Signatures remain verifiable only for the process lifetime when unset — documented in startup warning, but tests + hosted mode must require the env var.
4. **`trust proxy` unset** — rate limiter sees proxy IP in hosted mode → ineffective limits. Trivial fix, gated on deploy topology.
5. **Session tokens** — opaque tokens in sqlite, no rotation/expiry policy observed (verify: sessions table TTL). Needs explicit expiry + revocation list for hosted mode.
6. **No privacy surface** — no account deletion, data export, retention policy, or terms/privacy artifacts. Required before any external customer (directive §8) and GDPR-adjacent even for local-first (export/delete are trivial locally — build them).
7. **PII in audit ledger** — audit events carry principal names/emails in plaintext; append-only means deletion requests can't rewrite history. Decide: pseudonymize `actor` field or document "ledger is immutable, export notes this" — pick and record an ADR.
8. **LAN exposure posture** — API binds localhost by default now; `.env` documented `0.0.0.0` mode must not silently weaken auth (API key + session both accepted — either-or is correct, but document the threat model).

## Threat model notes (agentic surface)

- **Prompt injection via tool results**: adapters fetch external content; provider completions are downstream of untrusted input. Mitigation present: egress scoping limits exfil paths; add per-agent egress declarations + content-type allowlists (Phase 5).
- **Agent action authority**: the vault is the authority boundary — agents can *propose*, only principals *sign*. Keep it that way: never let a completion create a signer key or satisfy a quorum.
- **Simulation mode**: `AI_PROVIDER=simulation` outputs are deterministic fabrications — every surface must carry `[SIMULATED]`/`[DEMO DATA]` (enforced since the Nov remediation; keep auditing new surfaces).

## Phase 5 hardening backlog

- Tenant-scope enforcement + authorization tests per route (agent-permission tests per directive §9)
- Persistent WebAuthn challenge store; session expiry/revocation; trust-proxy config
- Secret rotation runbook (`VAULT_HMAC_SECRET`, `consul-master.key`, session secret)
- Prompt-injection eval suite (provider test fixtures; adversarial tool outputs)
- Data export (`GET /api/v1/account/export`) + account deletion with ledger-exception doc
- Dependency/secret scanning in CI (gh workflow exists — extend with gitleaks + audit)
