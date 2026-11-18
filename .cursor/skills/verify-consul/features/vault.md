# Approval Vault (dual-signature)

`/dashboard/vault` — HMAC dual-signature gate for milestone capital release: pending actions need two distinct role keys before an "executed tx" appears. **Entirely client-side** (`useState` signature ledger) — the page never calls the API, which makes it the most deterministic feature to drive.

## Sub-features

- Pending milestone actions with amount, counterparty, `N OF M SIGNED` progress
- Signer role selector: `INVESTMENT_DIRECTOR` (Dr. Sarah Kiprotich) / `MANAGING_DIRECTOR` (Kweku Mensah) / `LEGAL_COMPLIANCE_HEAD` + signer name
- `Sign with <role> Key` button → signature appended to the Cryptographic Signature Ledger; the same role cannot sign twice (button disables)
- Second distinct signature → status `APPROVED`, `Executed Tx:` hash rendered
- Server side exists separately: `GET /api/v1/orchestrator/vault/pending`, `POST /api/v1/orchestrator/vault/sign`, `GET .../vault/audit` — but the PAGE does not use them

## How to get to it (user POV)

Sidebar → Vault, or `http://localhost:3000/dashboard/vault`.

## Driving it with browse

```bash
$B goto http://localhost:3000/dashboard/vault
$B snapshot -i
$B screenshot <ev>/before.png          # "0 OF 2 SIGNED", "No signatures recorded yet"
$B click @e<sign>                       # Sign with INVESTMENT_DIRECTOR Key
$B snapshot -i                          # ledger now lists Dr. Sarah Kiprotich; button disabled for that role
$B select 'select' 'MANAGING_DIRECTOR'  # switch signer role
$B click @e<sign-again>                 # second signature
$B screenshot <ev>/approved.png         # APPROVED + Executed Tx hash
```

## Gotchas

- This is a UI-state simulation: signatures are generated in `handleSign` with a fake hash, nothing hits `/api/v1`, nothing persists — reload resets it. Proof of THIS page is visual only. The real vault contract is the API routes — drive those with `curl` if the claim under test is "the vault works", not "the vault page works".
- The role `<select>` uses real form semantics — `browse select <sel> <value>` works; match option values exactly (`MANAGING_DIRECTOR`, not the display name).
- Signing twice with the same role is correctly disabled — a second click on the same role is a no-op; switch roles between signatures.
