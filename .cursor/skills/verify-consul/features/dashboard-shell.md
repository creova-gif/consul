# Dashboard shell + navigation

`AppSidebar` + topbar shared across `/dashboard/*` (16 routes). The shell is how a user reaches every feature — if the shell breaks, everything is unreachable.

## Sub-features

- Sidebar navigation links to all dashboard sections (cofounder, workforce, vault, captable, covenants, dataroom, grants, hardware, integrations, investors, mentors, portfolio, regulatory, validation, applications)
- Topbar with overview widgets (metric sparklines, donut card) and ⌘K command palette trigger
- SettingsModal (BYOK key vault + token telemetry) — opened from the shell

## How to get to it (user POV)

Any `/dashboard/<section>` URL, or from `/` via the console CTA. Sidebar links are always visible; ⌘K (or the palette button) opens the command palette.

## Driving it with browse

```bash
$B goto http://localhost:3000/dashboard/cofounder
$B snapshot -i
# For each sidebar link ref: click, verify the URL and the page's own heading change.
$B url        # confirms where you landed
$B press Meta+k   # or click the palette trigger — palette overlay should appear
$B screenshot <ev>/palette.png
$B press Escape
```

Proof per route: the URL is the route you clicked AND the page body contains that section's own heading/markers (don't just check the URL — every page could share the shell and still 404 internally).

## Gotchas

- `components/SettingsModal.tsx` fetches relative `/api/v1/orchestrator/byok` and `/api/v1/orchestrator/telemetry/tokens` — **no Next rewrite exists**, so in dev these hit the Next server and 404. The modal opens but its BYOK/telemetry panes show stale/empty state. To prove the API side works, `curl http://localhost:8080/api/v1/orchestrator/byok` directly and note the UI bug.
- ⌘K depends on a real `Meta` keypress reaching the page; if `press Meta+k` does nothing in headless, click the palette trigger element instead.
- Next dev does lazy per-route compilation — first visit to each route can take seconds on this checkout. `wait --networkidle`, don't assume instant transitions.
