# Product Completion Tracker — Consul

> Living document for launch readiness. Updated each work cycle.
> Last updated: 2026-12-28

## Release gates

| Gate | Status | Evidence / notes |
|---|---|---|
| Product core | ✅ | Orchestrator, agents, vault/WebAuthn, BYOK, intel KG, webhooks — 139 API tests green |
| Architecture | ✅ | `docs/ARCHITECTURE.md`, modular monolith API + Next.js web |
| Backend | ✅ | Real business logic; SQLite persistence; org-scoped authz |
| Database | ✅ | `apps/api/src/db/sqlite.ts`, migrations inline, org isolation tested |
| Frontend | ✅ | Dashboard + marketing surfaces; standalone prod build |
| Brand / design system | ✅ | `DESIGN.md` v3 + Paper kit REV B + `docs/design/` governance |
| Marketing site | ✅ | **Fixed 2026-12-28**: standalone build was serving HTML for all CSS/JS (unstyled). Postbuild now ships `.next/static` + `public/` |
| Security | ✅ | `SECURITY.md`, `docs/THREAT_MODEL.md`, AES-256-GCM secrets, WebAuthn vault |
| Quality | ✅ | `npm test` 139/139, `tsc` clean both apps |
| Deployment | ✅ | launchd + Cloudflare Tunnel; consul.creova.one + consul-api.creova.one verified 200 |
| BYOK (open source) | ✅ | Per-org keys, auto provider resolution, OpenAI/Ollama implemented — commit `96a168f` |
| Repo hygiene | 🟡 | CONTRIBUTING.md added; issue/PR templates pending |

## Known honest limitations

- `activeAIProvider: simulation` until a user/org adds a BYOK key — by design for open source.
- Stripe billing code exists but the product is positioned open-core; no payments required to run.
- Integrations page now shows only real connectors (Stripe, webhooks, BYOK providers).
- Host is a single Mac via launchd — fine for launch; container deploy documented for scale.

## Fake-functionality sweep

| Surface | Was | Now |
|---|---|---|
| `/dashboard/integrations` | 12 hardcoded integrations, fake Connect toggles, fake webhook simulator, fake `lastSync`, wrong `api.founderos.io` URLs, fake "GCP Secret Manager" badge | Real BYOK status, real Stripe connector + sync, real webhook endpoints, contribute-on-GitHub card |
