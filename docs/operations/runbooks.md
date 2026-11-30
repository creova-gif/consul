# Operations Runbooks — Consul

2026-11-30 · local-first sqlite deployment; procedures verified where marked

## 1. Local dev

```bash
npm run dev            # scripts/dev.sh: api :8080 + web :3000 (verified content, restored)
# or separately: cd apps/api && npm run dev / cd apps/web && npm run dev
```
DB: `data/consul.db` (override basename via `CONSUL_DB_PATH`). Master key: `data/consul-master.key` (0600) or `CONSUL_MASTER_KEY`.

## 2. Backup & restore (sqlite)

```bash
# backup (safe while running — WAL checkpoint first)
sqlite3 data/consul.db "PRAGMA wal_checkpoint(TRUNCATE);" && cp data/consul.db data/consul.db.bak.$(date +%F)
# restore
cp data/consul.db.bak.YYYY-MM-DD data/consul.db   # stop api first
```
RPO: last checkpoint (~minutes with WAL). Verify: `GET /api/v1/audit/verify` recomputes the ledger hash chain after restore — **run it post-restore every time** (verified endpoint).

## 3. Deploy (unverified — B38)

`apps/api/Dockerfile` + `apps/web/Dockerfile` are multi-stage node:22-alpine builds (content restored this session). `infra/deploy-cloud-run.sh` targets Cloud Run. **Not yet proven end-to-end** — first deploy must validate: env vars (`CONSUL_API_KEY`, `CONSUL_MASTER_KEY`, `WEBHOOK_SECRET`, `WHATSAPP_APP_SECRET`, `STRIPE_*`), `CONSUL_BIND_ADDR`, CORS for the web origin, persistent volume for `data/`.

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
- Logs: stdout JSON-ish lines; no log pipeline yet (B41).

## 5. Incident: suspected webhook abuse

1. `GET /api/v1/webhooks/events` — inspect `verified:false`/`FAILED` events.
2. Rotate `WEBHOOK_SECRET`/`WHATSAPP_APP_SECRET`; unsigned traffic now fails closed.
3. Check `audit_events` for unexpected agent runs.

## 6. User data rights (B36 pending)

Account deletion/export endpoints not yet built — interim: manual sqlite row removal per `user_id` + `org_id` scope; document in privacy page when B36 lands.
