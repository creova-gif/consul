# Operations Runbooks — Consul

2026-11-30 · local-first sqlite deployment; procedures verified where marked

## 1. Local dev

```bash
npm run dev            # scripts/dev.sh: api :8080 + web :3000 (verified content, restored)
# or separately: cd apps/api && npm run dev / cd apps/web && npm run dev
```
DB: `data/consul.db` (override basename via `CONSUL_DB_PATH`). Master key: `data/consul-master.key` (0600) or `CONSUL_MASTER_KEY`.

## 2. Backup, restore & disaster recovery (sqlite)

### Scheduled backup
```bash
# safe while running — WAL checkpoint first, then copy db + master key
sqlite3 data/consul.db "PRAGMA wal_checkpoint(TRUNCATE);"
cp data/consul.db "data/consul.db.bak.$(date +%F-%H%M)"
cp data/consul-master.key "data/consul-master.key.bak.$(date +%F-%H%M)"   # if present
```
Ship both files off-box (object storage / secondary host). **The DB without the master key cannot decrypt BYOK keys** — losing `consul-master.key` is a separate disaster; back it up independently and never commit it.

### Restore procedure
1. Stop the API (`systemctl stop consul-api` / kill the process).
2. `cp data/consul.db.bak.YYYY-MM-DD data/consul.db` (and restore `-wal`/`-shm` siblings if present).
3. Start the API; confirm `GET /health` → 200.
4. **Verify ledger integrity**: `GET /api/v1/audit/verify` — recomputes the audit hash chain; must return intact. Run this after *every* restore.
5. Spot-check: `GET /api/v1/briefing?orgId=local`, one vault action, one run's events.

### Failure scenarios
| Scenario | Detection | Action |
|---|---|---|
| Corrupt/truncated DB | API 500s on boot or queries | Restore newest backup; if none, `sqlite3 data/consul.db ".recover"` into a fresh file |
| Lost volume (container redeploy) | Empty DB after restart | Restore backup; then re-run onboarding seed if needed |
| Lost master key | BYOK keys undecryptable at boot | Restore key from backup; keys are unrecoverable without it |
| Bad deploy | Health check fails / errors spike | Roll back image tag; DB schema is additive-only so old image runs on new DB safely |

RPO: last scheduled backup (recommend hourly in production). RTO: ~15 min for file restore + verification. sqlite single-file makes restore trivially fast; the real risk is **not having an off-box copy** — automate the backup script, don't rely on manual runs.

## 3. Deploy

`apps/api/Dockerfile` + `apps/web/Dockerfile` are multi-stage node:22-alpine builds with HEALTHCHECKs; the web image uses Next `output:'standalone'`. **Both images build and serve verified** (2026-12-01): api refuses to boot without `CONSUL_API_KEY` under NODE_ENV=production (fail-fast confirmed), serves `/health` + `/metrics` with the key set; web serves all routes. Web client bundle bakes the API origin at build time — pass `--build-arg NEXT_PUBLIC_API_URL=<public-api-origin>` when the API isn't on localhost:8080. `infra/deploy-cloud-run.sh` targets Cloud Run. First deploy must validate: env vars (`CONSUL_API_KEY` — **mandatory in production, API refuses to boot without it**, `CONSUL_MASTER_KEY`, `WEBHOOK_SECRET`, `WHATSAPP_APP_SECRET`, `STRIPE_*`), `CONSUL_BIND_ADDR`, `CONSUL_CORS_ORIGIN` for the web origin, and a persistent volume mounted at the data dir for `data/`.

Env checklist for any non-localhost deploy:
- `CONSUL_API_KEY` — required if binding publicly (solo mode is open by design)
- `CONSUL_MASTER_KEY` — required to decrypt BYOK keys across restarts
- `WEBHOOK_SECRET` — required; unsigned webhooks are rejected (fixed this cycle)
- `WHATSAPP_APP_SECRET` + `WHATSAPP_VERIFY_TOKEN` — required for WhatsApp webhook
- `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` + `STRIPE_PRICE_SOLO/TEAM/STUDIO` — subscription billing (checkout, portal, `customer.subscription.*` sync). Unset → checkout/portal return honest 503.
- `RESEND_API_KEY` + `MAIL_FROM` — invite emails; unset → invites still work via shareable token (`acceptPath`). `MAIL_FROM` must be a verified Resend domain to reach non-owner addresses (`onboarding@resend.dev` only delivers to the Resend account owner).
- `CONSUL_WEB_URL` — public web origin used in emailed invite links and Stripe checkout return URLs (defaults to first `CONSUL_CORS_ORIGIN` entry).
- `AI_PROVIDER` + provider keys — selects the default completion provider; unset → `simulation`. BYOK keys can also be set per-org at runtime via `POST /api/v1/orchestrator/byok` (encrypted at rest with `CONSUL_MASTER_KEY`).
- `AI_PROVIDER=ollama` + `OLLAMA_BASE_URL` + `OLLAMA_MODEL` — self-hosted inference, no key required (defaults to `http://localhost:11434`). The Ollama host is automatically added to the model egress allowlist; `OLLAMA_THINK=true` re-enables reasoning on thinking models (disabled by default — agent loops want direct completions). The provider uses Ollama's native `/api/chat` because `/v1/chat/completions` ignores `think:false`.

### Stripe catalog (CREOVA acct_1UcXZDJkbOdgWtEb)

| Plan | Live price | Test/sandbox price |
|---|---|---|
| Solo $29/mo flat | `price_1Uhv2KJkbOdgWtEb22zEjMoT` | `price_1UhvBzJkbOdgWtEb1kh82uq1` |
| Team $19/seat/mo | `price_1Uhv2yJkbOdgWtEbFOqgGSx0` | `price_1UhvCCJkbOdgWtEbcRP6LdUM` |
| Studio $199/mo flat | `price_1Uhv2zJkbOdgWtEbWQaoyoDs` | `price_1UhvCCJkbOdgWtEbcr1edo9K` |

Billing model: Team is per-seat (checkout `quantity=seats`); Solo/Studio are flat (`quantity=1`) — encoded in `apps/api/src/billing/stripe.ts` `PER_SEAT_PLANS`.

Local webhook dev: `stripe listen --forward-to localhost:8080/api/v1/webhooks/stripe --events checkout.session.completed,customer.subscription.created,customer.subscription.updated,customer.subscription.deleted,payment_intent.succeeded` → prints a `whsec_` for `STRIPE_WEBHOOK_SECRET`. For deployed envs create a webhook endpoint in the Stripe dashboard pointing at `https://<api-host>/api/v1/webhooks/stripe` with the same event list.

## 4. Health & observability

- `GET /health` — liveness.
- `GET /api/v1/audit/verify` — ledger integrity.
- Token spend: `GET /api/v1/orchestrator/telemetry/tokens`.
- Logs: stdout JSON-ish lines; `/metrics` exposes Prometheus counters (requests, errors, latency buckets) — scrape with any Prometheus-compatible collector.
- Log pipeline: still stdout-only (structured JSON logging is the next observability step).

## 5. Incident: suspected webhook abuse

1. `GET /api/v1/webhooks/events` — inspect `verified:false`/`FAILED` events.
2. Rotate `WEBHOOK_SECRET`/`WHATSAPP_APP_SECRET`; unsigned traffic now fails closed.
3. Check `audit_events` for unexpected agent runs.

## 6. User data rights (B36 shipped)

`GET /api/v1/account/export` returns the user's data as JSON; `DELETE /api/v1/account` deletes the account (refuses while the user is the last OWNER of any org).

## 7. Always-on local deployment (consul.creova.one)

Production build served from the founder's Mac via launchd + Cloudflare Tunnel (2026-12-27):

| Service | launchd label | Command | Port |
|---|---|---|---|
| API | `com.consul.api` | `node apps/api/dist/index.js` (cwd `apps/api`, env from `apps/api/.env`) | 8080 |
| Web | `com.consul.web` | `node .next/standalone/apps/web/server.js` (cwd `apps/web`) | 3000 |
| Tunnel | `com.consul.tunnel` | `cloudflared tunnel --config ~/.cloudflared/consul.yml run consul` | — |

- Public URLs: `https://consul.creova.one` (web), `https://consul-api.creova.one` (API). DNS CNAMEs on `creova.one` route to tunnel `7433b0f7-59f5-470d-865f-5c551b53ad22`.
- Web build requires `NEXT_PUBLIC_API_URL=https://consul-api.creova.one` at **build time** (inlined into client bundles); after `next build`, copy `.next/static` + `public` into `.next/standalone/apps/web/` and add `{"type":"commonjs"}` package.json there (mirrors `apps/web/Dockerfile`).
- API runs `NODE_ENV=production` → `CONSUL_API_KEY` mandatory; sessions satisfy `requireApiKey`, anonymous gets 401.
- Logs: `~/Library/Logs/consul/{api,web,tunnel}.{log,err.log}`.
- Manage: `launchctl kickstart -k gui/$(id -u)/com.consul.<svc>`; unload: `launchctl bootout gui/$(id -u)/com.consul.<svc>`.
- Caveats: requires the Mac awake + logged in; SQLite lives in `data/consul.db` (gitignored, single file — back it up off-box). Stripe webhooks still need either `stripe listen --forward-to localhost:8080/...` or a dashboard endpoint at `https://consul-api.creova.one/api/v1/webhooks/stripe`.
