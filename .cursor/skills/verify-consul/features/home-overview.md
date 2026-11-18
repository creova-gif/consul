# Landing page + DAG simulator

The public landing page (`apps/web/app/page.tsx`). Pitches "run a 15-person startup" with an interactive goal→DAG resolver demo, mode toggle, and startup-archetype cards. Fully client-side — no API dependency.

## Sub-features

- FOUNDER / ACCELERATOR mode toggle (changes hero copy and metrics)
- Startup archetype cards (e.g. `B2B Enterprise SaaS`) — selecting one swaps the goal text, headcount and burn-savings figures
- Goal input (monospace text field) + `Decompose & Execute` button → simulated DAG resolution (`Resolving DAG...` spinner state, then step cards)
- `CANVAS` / `CARDS` view toggle for the DAG visual (NodeGraphCanvas vs card list)
- CTA links into `/apply` and `/dashboard/*`

## How to get to it (user POV)

Open `http://localhost:3000/` — the landing page IS the front door. "Enter the Console" / nav links lead to `/dashboard/*`; `/apply` is the accelerator application form.

## Driving it with browse

```bash
$B goto http://localhost:3000/
$B wait --networkidle
$B snapshot -i          # find @refs for FOUNDER/ACCELERATOR, archetype card, Decompose & Execute, CANVAS/CARDS
$B click @e<accelerator>   # mode flips; hero copy changes
$B click @e<archetype-2>   # goal input text + metrics change
$B click @e<decompose>     # button shows "Resolving DAG..."
$B wait 2500               # sim finishes (setTimeout-driven)
$B screenshot <ev>/dag.png
$B click @e<cards>         # canvas → cards view
```

## Gotchas

- `handleSimulate` is `setTimeout`-driven client state — the "Resolving DAG..." → resolved sequence is UI simulation by design, not an API call. No `network` POST should fire; if the goal is to prove the REAL resolver, that's `workforce.md`, not this demo.
- `@eN` refs change after every snapshot — re-snapshot after each click.
- Lucide icons mean many buttons have no text; match on surrounding text nodes in the snapshot.
