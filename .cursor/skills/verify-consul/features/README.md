# Consul feature map

User-facing features worth driving, from the user's point of view. Each file says how to reach the feature, how to drive it with the `browse` harness (or `curl`), and what observable end state proves it works.

Routes live under `apps/web/app/`; API routes under `apps/api/src/index.ts`. This map is the maintained verification source — when a feature is added, renamed, or breaks, update the file, don't weaken the journey.

| Feature | Route | Drive | Status |
|---|---|---|---|
| [Landing + DAG simulator](home-overview.md) | `/` | browse | mapped |
| [Dashboard shell + navigation](dashboard-shell.md) | `/dashboard/*` | browse | mapped |
| [Agentic Co-Founder](cofounder.md) | `/dashboard/cofounder` | browse + curl + sqlite | **known-broken API path — see Gotchas** |
| [Workforce / Autonomous Resolver](workforce.md) | `/dashboard/workforce` | browse + curl | mapped (has silent fallback — verify the POST) |
| [Approval Vault](vault.md) | `/dashboard/vault` | browse | mapped (client-state only) |

Unmapped routes exist as dashboard pages (`captable`, `covenants`, `dataroom`, `grants`, `hardware`, `integrations`, `investors`, `mentors`, `portfolio`, `regulatory`, `validation`, `applications`) plus `/apply`. Map them when a drive touches them.

## Auth gate (learned 2026-11-28)

The "no auth on dev stack" note in SKILL.md only holds when the API is unreachable. With a live API every route renders a "Consul Sign-in" card (`/api/v1/auth/me` returns `authMode: "accounts"`). To get past it:

- **Isolate the DB**: launch the API with `CONSUL_DB_PATH=verify-<name>.db` — a *fresh* filename keeps the users table empty, which keeps bootstrap open. Existing `data/*.db` files from prior runs already contain an ADMIN, which closes bootstrap ("an ADMIN must register additional users"). DB files land in repo-root `data/` regardless of which `apps/api` path the server was started from.
- **Bootstrap path**: `/login` → "Create first account" → fill Name/Email/Password → "Create admin & sign in" → session cookie, redirected to `/`. Fill each field from a *fresh* `snapshot -i` — React re-renders can swap refs and `fill` can leave a field empty while looking filled.
- **CORS**: the API allowlist is `CONSUL_CORS_ORIGIN` (default `localhost:3000` only). Any web port ≠3000 needs it set explicitly, e.g. `CONSUL_CORS_ORIGIN=http://localhost:3201`.
- **Kill the listener, not the wrapper**: `nohup ... &` reports the wrapper's PID; the real `node` process is a different PID. Find it with `lsof -nP -iTCP:<port> -sTCP:LISTEN` or `/health`'s `uptimeSeconds` will keep lying that an old process is still serving.
- Port 3000 on this machine is owned by a `com.docke` (Docker) listener — alternate ports are required, not optional.
