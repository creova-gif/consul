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
