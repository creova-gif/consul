# Contributing to Consul

Consul is an open-source agentic co-founder OS. Contributions are welcome —
especially new model providers, data connectors, skills (Markdown agent
personalities), and fixes to real user-facing workflows.

## Development setup

```bash
npm install
npm run dev:api   # Express orchestrator on :8080
npm run dev:web   # Next.js dashboard on :3000
```

Copy `.env.example` to `.env` and fill in what you need. The app runs in
**simulation mode** with zero keys — perfect for UI work. Add a provider key
(or point Ollama at a local model) to exercise real agent reasoning.

## Where things live

| Area | Path |
|---|---|
| API (Express) | `apps/api/src/` |
| Web (Next.js App Router) | `apps/web/app/` |
| Design tokens | `apps/web/app/globals.css`, `tailwind.config.js`, `DESIGN.md` |
| Agent skills | `apps/api/src/skills/*.md` |
| DB (SQLite) | `apps/api/src/db/sqlite.ts` |
| Tests | `apps/api/src/__tests__/` |

## Ground rules

1. **No fake functionality.** Every button calls a real endpoint; every
   number on screen comes from the database or a provider. Simulated data
   must be labeled `[SIMULATED]`.
2. **BYOK, never platform keys.** Do not add code paths that require a
   Consul-hosted LLM key. Users bring their own (see
   `apps/api/src/ai/provider.ts`).
3. **Design contract.** UI changes follow `DESIGN.md` — lifecycle colors
   are semantic (attested/pending/rejected/settled), never decorative.
4. **Tests.** `npm test` in `apps/api` must stay green. Add tests for new
   endpoints and store methods.

## Adding an integration

Connectors live in `apps/api/src/integrations/` (see `stripe-sync.ts` for
the pattern): fetch external data, normalize it, write into the venture
KG via `ventureIntel`. Register the connector in
`GET /api/v1/intel/connectors` and surface it on
`apps/web/app/dashboard/integrations/page.tsx`. Webhook receivers go under
`apps/api/src/webhooks/` and mount in `index.ts`.

## Pull requests

- One coherent change per PR; describe the *why* in the body.
- Include tests and a note on deployment/rollback impact.
- Do not commit secrets, `.env` files, or `data/*.db`.
