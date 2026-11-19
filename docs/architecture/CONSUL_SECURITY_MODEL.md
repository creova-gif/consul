# Consul — Security Model

Status: PROPOSED · Baseline: `docs/audits/CONSUL_BASELINE_AUDIT.md` (Phase 0 landed @ `22bc278`)

This model treats agents as **untrusted-but-capable principals**: they can read memory, call models, and propose actions with real-world side effects. The architecture assumes every LLM output is potentially adversarial and every tool call potentially destructive.

## 1. Principals

| Principal | Credential | Scope |
|---|---|---|
| Human user | session/JWT (Phase 3) — `local` user until then | full within own org |
| Service/machine (CLI, scripts) | `CONSUL_API_KEY` Bearer (exists today) | same as owning user; no impersonation claims |
| Agent | `AgentContract` identity + delegated grant — not a credential, a policy object | only declared tools + memory scopes; can propose, never self-approve |
| Webhook sender (Meta/WhatsApp) | provider-native signature (verify token / HMAC) | write-only ingest into quarantine queue |

**Rule:** agents never hold API keys. `runtimeKeys` (BYOK) is gateway-internal; agents call `ModelGateway.complete()`, never providers directly.

## 2. Threat model (STRIDE, abbreviated)

| Threat | Current state | Required control |
|---|---|---|
| Spoofed signer | `signerName` is a self-asserted string in a POST body | signer = authenticated principal (Phase 3); until then vault is dev/simulation only and labeled as such |
| Tampered approval record | row mutable in sqlite | append-only audit with hash chain (`prev_hash`) + signed export (Phase 3) |
| Privilege escalation | no authz existed pre-Phase-0; bearer key now | RBAC roles (`OWNER`, `MEMBER`, `VIEWER`, `AGENT`) + per-route permission checks |
| Info disclosure across tenants | single-tenant assumption | `org_id` scoping enforced in repository layer, not handlers |
| Prompt injection → tool misuse | tools don't exist yet | see §3 tool tiers; injected content can only *propose*, never invoke HIGH-tier tools without human approval |
| Secret leakage | hardcoded vault secret removed; BYOK masked-only | §4 secrets policy |
| Replay of approvals | HMAC includes actionId+createdAt but no nonce/expiry | approval tokens single-use, bound to action state + expiry (already in vault types) |
| DoS | no rate limiting | token-bucket middleware on `/api/v1/*` (Phase 1, cheap: `express-rate-limit`) |

## 3. Tool permission tiers (the load-bearing control)

Every `ToolDescriptor` declares a tier; the runtime enforces:

| Tier | Examples | Gate |
|---|---|---|
| `READ` | memory search, file read in workspace, web fetch | agent autonomy allowed |
| `WRITE_LOCAL` | create artifact, update task, remember() | agent autonomy allowed; logged |
| `EXTERNAL_READ` | call external API read-only | allowed with per-tool rate limit + domain allowlist |
| `CONSEQUENTIAL` | send message, mutate external system, spend money | **requires human approval via vault lifecycle** — agent can only `propose()` |
| `SANDBOX_ONLY` | code execution | isolated process/network policy; result labeled `simulated-unverified` unless confirmed externally |

The tool layer does input-schema validation (zod) on *every* call — model output is parsed, never executed raw.

## 4. Secrets policy

- `VAULT_HMAC_SECRET` — required for stable signatures; ephemeral boot key when absent (shipped). Phase 3: load from OS keychain/`data/.secrets` (0600) generated on first run, not env alone.
- `CONSUL_API_KEY` — machine auth; never committed; rotation = new env + restart.
- BYOK provider keys — today: memory-only + masked display. Phase 3: encrypted-at-rest column (AES-256-GCM, key from local keychain) with explicit `consul keys set` CLI, never via unauthenticated POST.
- **Redaction:** `utils/pii.ts` already exists — extend to a single `redactSecrets(text)` applied to all logs and memory ingest (API keys, bearer tokens, PEM blocks).

## 5. Approval vault — the honest lifecycle (replaces D8 simulation)

```
PROPOSED    agent/tool requests action → row persisted, signatures=0
AUTHORIZED  required human signatures collected (authenticated principals,
            not self-asserted names; asymmetric sig or WebAuthn assertion,
            not shared-secret HMAC — see audit D2/D8 note)
EXECUTING   runtime invokes the consequential tool; status row updated
CONFIRMED   external outcome verified (webhook receipt, API read-back,
            chain tx lookup) — NOT declared by the executing agent
FAILED      tool error / external rejection — recorded with evidence
RECONCILED  manual resolution after ambiguity — requires human note
```

`executionTransactionHash` is only ever written at CONFIRMED, sourced from the external system's confirmation — never manufactured in the client (current UI sim is labeled `simulation` until Phase 3).

## 6. Audit & observability

- `audit_events` table: `org_id, actor, action, target, payload_hash, prev_hash, created_at` — hash chain gives tamper-evidence without a ledger product.
- Token telemetry (exists) extends to per-run/per-agent cost attribution.
- Every run ships a trace: `run_id → tasks → steps → tool/model calls` for `cofounder`, `resolver`, and any future mode — the `verify-consul` skill drives the UI proof; traces prove the backend story.

## 7. What's intentionally NOT in v1

- mTLS/internal service mesh (single-process for now)
- QUIC/HTTP-3 in-process — Node has no stable QUIC server; h2/h3 is delegated to a terminating edge (ADR-06). Localhost gains nothing from QUIC.
- SOC2-style controls, SSO/SAML, SCIM
- Content-security-policy hardening pass on the web app (tracked as debt; Next defaults plus `helmet` on API is the Phase 1 floor)
