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
| Quality | ✅ | `npm test` 146/146, `tsc` clean both apps |
| Deployment | ✅ | launchd + Cloudflare Tunnel; consul.creova.one + consul-api.creova.one verified 200 |
| BYOK (open source) | ✅ | Per-org keys, auto provider resolution, OpenAI/Ollama implemented — commit `96a168f` |
| Repo hygiene | ✅ | CONTRIBUTING.md, PRODUCT_COMPLETION_TRACKER.md, bug-report + integration-request issue templates, PR template |

## Known honest limitations

- `activeAIProvider` is `ollama` on prod via local `qwen3.5:latest` (no key needed); cloud BYOK still available per-org. `simulation` remains the fallback when no provider is configured.
- Stripe billing code exists but the product is positioned open-core; no payments required to run.
- Integrations page now shows only real connectors (Stripe, webhooks, BYOK providers).
- Host is a single Mac via launchd — fine for launch; container deploy documented for scale.

## Fake-functionality sweep

| Surface | Was | Now |
|---|---|---|
| `/dashboard/integrations` | 12 hardcoded integrations, fake Connect toggles, fake webhook simulator, fake `lastSync`, wrong `api.founderos.io` URLs, fake "GCP Secret Manager" badge | Real BYOK status, real Stripe connector + sync, real webhook endpoints, contribute-on-GitHub card |
| `/` hero + metrics | Garry Tan attribution banner, "15-person startup" headline off-kit, donut/sparkline demo-metric cards, false "11 pre-wired rails" claim | Paper kit hero ("Own your intelligence.", attested eyebrow/CTA colors verified via CDP), mechanism proof strip, honest integrations CTA — commit `59e6162` |
