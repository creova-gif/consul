# Approval Vault (dual-signature)

`/dashboard/vault` — HMAC/WebAuthn dual-signature gate for milestone capital release: pending actions need two distinct role signatures before an "executed tx" appears. **API-backed** — the page reads `/api/v1/orchestrator/vault/{pending,audit,adapters,webauthn/credentials}` on load and signs via `POST /api/v1/orchestrator/vault/sign`; nothing is client-faked.

## Sub-features

- Pending milestone actions with amount, counterparty, `securityTier`, expiry
- Active Signer Identity derived from the session principal — no client-side identity picker; ADMIN/service → `MANAGING_DIRECTOR`, others → `INVESTMENT_DIRECTOR`
- `Register Key` — WebAuthn credential registration; signers with a registered credential get the challenge → browser-assertion ceremony (`vault/webauthn/sign/options` → `vault/sign` with `webauthn` block). Signers without a credential sign via HMAC fallback; `signatureScheme: "HMAC"` is honestly recorded per signature
- Two distinct `signerRole` signatures → `APPROVED` + `AWAITING_EXECUTION`. Note: the enforced invariant is distinct *roles*, not distinct *principals* — one admin can satisfy both offices via HMAC fallback; the ledger records `signerName` + `signatureScheme` so this is visible, not hidden
- `Mark Executed` → `EXECUTING` (manual adapter); operator attests via `POST .../vault/:actionId/confirm` (`externalRef`, `proof`, `attestedBy`) → `CONFIRMED` (UI: SETTLED). `Settle via sandbox` uses the programmable adapter, which auto-confirms
- Reject via `POST .../vault/:actionId/reject` → `REJECTED`. Rejected and settled actions live in the durable Settlement Ledger, not the pending queue
- `Certificate` links on ledger rows → settlement certificate documents

## How to get to it (user POV)

Sidebar → Dual-Sig Vault, or `http://localhost:3000/dashboard/vault`. Requires a signed-in session when the API is live in `accounts` mode (bootstrap an ADMIN first — see features/README.md auth gate).

## Driving it

API contract (highest-fidelity proof — the page only renders it):

```bash
curl  :8123/api/v1/orchestrator/vault/pending                        # anonymous OK in solo mode
curl -X POST :8123/api/v1/orchestrator/vault/sign \
  -H "authorization: Bearer $TOK" \
  -d '{"actionId":"act_…","signer":{"signerRole":"INVESTMENT_DIRECTOR","signature":"s1"}}'
curl -X POST :8123/api/v1/orchestrator/vault/act_…/reject -d '{"reason":"…"}'
curl -X POST :8123/api/v1/orchestrator/vault/act_…/execute -d '{"adapter":"manual"}'
curl -X POST :8123/api/v1/orchestrator/vault/act_…/confirm \
  -d '{"externalRef":"ref","proof":"…","attestedBy":"Name"}'
```

Then browse: `/dashboard/vault` should render the same ledger the API returns — sign/execute state must match `vault/audit` byte-for-byte (actionIds, status, executionState). DB side-effects land in `data/<db>.db` `vault_actions` (`status` column + full `payload` JSON, which carries `executionState`).

## Gotchas

- Anonymous signing is refused: `401 "Sign-in required — vault signatures bind to the authenticated principal"`. In `solo` authMode the principal is anonymous → create an account first.
- Creating the first ADMIN flips `authMode` `solo` → `accounts`: previously-anonymous endpoints (`vault/pending`, `vault/audit`) then require `Authorization: Bearer <token>` — by design, not a regression.
- `Mark Executed` does NOT fabricate a tx hash — it parks the action in `EXECUTING` until `/confirm` (manual) or a programmable adapter settles it. A UI that stayed EXECUTING is correct behavior, not a hang.
- The 2026-11 doc described this page as "entirely client-side (`useState` ledger, fake hash)" — stale as of the API-backed rewrite; if you see client-faked state return, that IS a defect.
- `login/page.tsx` unreachable-message used to hardcode `:8080`; now interpolates `apiBaseUrl()` — if you see a hardcoded port in an error, check which branch you're on.
