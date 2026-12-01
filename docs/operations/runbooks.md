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
- `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` — settlement rail only (not billing yet)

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

## 6. User data rights (B36 pending)

Account deletion/export endpoints not yet built — interim: manual sqlite row removal per `user_id` + `org_id` scope; document in privacy page when B36 lands.
