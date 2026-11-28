# CDS Design Tokens — Consul Design System v1.0

Single authoritative token set. Values marked **Paper** were extracted
from the approved file's computed styles on 2026-11-27; values marked
**CDS-derived** are system extensions proposed by CDS (pending design
review, not Paper-extracted).

Machine-readable source of truth: `apps/web/brand/tokens.json`.
CSS binding: `apps/web/app/globals.css` (`--consul-*`).
Tailwind binding: `apps/web/tailwind.config.js` (`consul.*`).

## Night register — surfaces (Paper, board 02 OBSIDIAN RAMP)

| Token | CSS var | Value | Role |
|---|---|---|---|
| `consul-void` | `--consul-void` | `#08090D` | Root viewport |
| `consul-ground` | `--consul-ground` | `#0B0D12` | Navigation, side rails |
| `consul-panel` | `--consul-panel` | `#12151D` | Cards, modals, palette |
| `consul-raised` | `--consul-raised` | `#1A1E28` | Inputs, dropdowns, hover |
| `consul-hairline` | `--consul-hairline` | `#23262F` | Borders, dividers |

## Ink ramp (Paper, board 02)

| Token | Value | Role |
|---|---|---|
| `consul-muted` | `#8A8D98` | Captions, inactive labels |
| `consul-secondary` | `#C9CBD4` | Body text on obsidian |
| `consul-ink` | `#F2F1EC` | Primary text ("paper-ink" on board) |

## Lifecycle semantics (Paper, board 02 THE CONTRACT)

| Token | Value | Contract |
|---|---|---|
| `consul-attested` | `#22D3EE` | Signed / verified / cited — only when proof exists |
| `consul-pending` | `#F59E0B` | Queued for signature — unsigned, not "warning" |
| `consul-rejected` | `#FB7185` | Denied / failed / breached |
| `consul-settled` | `#34D399` | Fully signed + executed — terminal state |

NEVER: semantic hue as decoration · two semantics in one element ·
gradients on state · light surfaces inside the instrument.

## Identity hue (Paper, board 06)

| Token | Value | Contract |
|---|---|---|
| `consul-agent` | `#6366F1` | Agent identity (WHO) — sigils, workforce surfaces, delegation edges. Never a status. |
| `consul-agent-ink` | `#A5B4FC` | **CDS-derived** light indigo for agent text on obsidian |

## Day register — documents only (Paper, board 10)

| Token | Value | Note |
|---|---|---|
| `consul-day-paper` | `#F7F5F0` | Paper ground |
| `consul-day-ink` | `#1B1A17` | Document ink |
| `consul-day-attested` | `#0E7490` | **CDS-derived** ink-depth attested (cyan-700) |
| `consul-day-pending` | `#B45309` | **CDS-derived** (amber-700) |
| `consul-day-rejected` | `#BE123C` | **CDS-derived** (rose-700) |
| `consul-day-settled` | `#047857` | **CDS-derived** (emerald-700) |

## Type roles (Paper, board 03)

| Role | Family | Weights | CSS var | Tailwind |
|---|---|---|---|---|
| Display | Space Grotesk | 700 | `--font-cds-display` | `font-display` |
| Body | Instrument Sans | 400/600 | `--font-cds-body` | `font-sans` |
| Data | JetBrains Mono | 400–700 | `--font-cds-data` | `font-mono` |

Faces are vendored woff2 in `apps/web/public/fonts/` (latin subset —
documented limitation; extend with `latin-ext` if i18n requires).
Enforcement: `body` uses body role; `h1–h3` use display role with
-0.02em tracking (never italic, never below 24px per spec).

Scale: 32 · 24 · 18 · 15 · 13 · 11(mono) · 10(label).

## Synchronization

Paper is the visual source of truth. To change a token: update Paper
→ regenerate `brand/tokens.json` → update `globals.css` → update
Tailwind config → update this file. All four are checked in one PR;
`docs/design/DESIGN_CHANGE_POLICY.md` gates who may approve.

## CDS-derived rules (pending design review)

### Data-visualization palette
The Paper kit defines no categorical dataviz palette. Rule: categorical
series differentiate on the **neutral ramp only** — `ink #F2F1EC`,
`secondary #C9CBD4`, `muted #8A8D98`, `raised/hairline` for baselines.
Reserved hues never carry data: a breach bar earns `rejected` only when the
datum IS a rejection/breach state. Agent-derived series may use `agent`
indigo (identity, not state). Implemented in RadialSpeedometer,
RevenueAreaChart, OverviewDonutCard, EqualizerBarChart, MetricSparklineTile,
AiInsightsCard.

### Interactive accent
Hover/focus affordances brighten on the neutral ramp
(`hairline → muted`, `secondary → ink`). `attested` cyan is not a general
interactive accent — it means signed/verified, and is preserved only where
the element genuinely carries that state (vault signature chips, attestation
markers). Page-level sweep of remaining accent-borrow usages is tracked in
DESIGN_MANIFEST.json knownDeviations.

### Simulation disclosure
`[SIMULATED]` artifacts: dashed `consul-muted` border, mono tag, never
animate. Edge flow animation allowed only while a user-initiated run is
actively playing (`laser-line--live`).
