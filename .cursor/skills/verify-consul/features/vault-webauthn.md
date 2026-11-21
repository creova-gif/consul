# Vault — WebAuthn signing ceremonies

**Route:** `/dashboard/vault` · **Surface:** `apps/web/app/dashboard/vault/page.tsx` + `apps/api/src/agents/webauthn.ts`

## Reach

`/dashboard/vault` → "Register Key" button on the signer-identity switcher.

## Drive

```bash
$B goto http://localhost:3200/dashboard/vault   # any port web runs on
$B wait --networkidle
$B snapshot -i               # find "Register Key" ref
$B network --clear; $B click @eN
$B network                   # must show POST /webauthn/register/options → 200
```

## Proves

- `POST /api/v1/orchestrator/vault/webauthn/register/options` → **200** with a
  well-formed PublicKeyCredentialCreationOptions: `rp.id` matches the API host,
  `attestation: "none"` (no hardware trust chain claimed — honest), `timeout: 60000`,
  user bound to `signerRole:signerName`, a fresh single-use `challenge`.
- Sign fallback: with **no** registered credential, "Sign with &lt;ROLE&gt; Key"
  POSTs `/vault/sign` directly (no ceremony options call) and the vault records
  `signatureScheme: HMAC` (dev) — visible as an `[HMAC]` tag in the ledger row.
- With a credential registered, the same button must first POST
  `/webauthn/sign/options` — the strongest-ceremony precedence is observable
  on the wire.

## Gotchas

- **CORS**: browser→API calls need the web origin in `CONSUL_CORS_ORIGIN`
  (comma-separated; default covers `:3000` only). On a non-default web port,
  launch the API with e.g.
  `CONSUL_CORS_ORIGIN='http://localhost:3000,http://localhost:3200'`.
  Symptom when missing: page renders "Vault unavailable — did not respond"
  and every fetch shows a CORS preflight failure in `console --errors`.
- **Accounts mode**: `data/consul.db` may contain users → vault redirects to
  `/login`. For a clean drive, launch the API on a scratch DB
  (`CONSUL_DB_PATH=/tmp/consul-verify.db`) — solo mode opens reads and seeds
  two pending actions (`seedDefaultRequests`).
- **Headless boundary**: `startRegistration`/`startAuthentication` never resolve
  in headless Chrome (no authenticator, no way to dismiss the platform prompt).
  The `catch` maps `NotAllowedError` to an honest "ceremony cancelled" message —
  verifiable only with a real/virtual authenticator (CDP `WebAuthn` domain is
  not exposed by the browse CLI). Verification ends at the options call;
  the unit suite (`webauthn.test.ts`) covers ceremony verify with injected deps.
- **DB scratch note**: audit evidence for a drive lives in the scratch DB, not
  `data/consul.db`.
