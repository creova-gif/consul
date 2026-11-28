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

### Interactive accent (board 08 — PRODUCT UI)
"Primary action is filled cyan; secondary is hairline." `attested` cyan is
the brand's action hue AND its state hue: every primary CTA renders
`bg-consul-attested text-consul-void`; secondary actions are hairline
outline buttons. Agent-affordance actions (buttons that invoke an agent)
render `bg-consul-agent` indigo — the WHO axis. Hover/focus affordances
otherwise brighten on the neutral ramp (`hairline → muted`,
`secondary → ink`). Cyan is still never decorative: it is allowed on
primary actions, true attestation markers, focus rings, and the sidebar
active-nav edge — nowhere else.

### State tags (board 08)
States render as bracketed mono tags `[ STATE ]` — "a state must read in
text", never dot-colours alone. `.cds-tag` + `.cds-tag--{state}` in
globals.css emits the brackets via pseudo-elements and a thin state-hue
border on transparent bg; `components/cds/StateTag.tsx` wraps it for new
code. Legacy `bg-{hue}/10` fill chips were migrated in bulk.

### Web vs day register (board 07)
Night register everywhere on .com — product and site share the instrument
panel. `day-*` tokens exist ONLY for documents (`app/certificate/`); they
must never appear in app/marketing UI. CTAs are action-named ("Run the
ledger", "Read the source") — never promises ("Get started free"). Nothing
animates on scroll; proof over persuasion — sections cite a mechanism (hash,
run id, file path), no stock imagery or testimonial carousels.

### Status vocabulary (board 04)
The only words that mean state — display text is canonical even when the
API enum differs (APPROVED renders ATTESTED, COMPLETED renders DONE,
EXECUTING renders RUNNING, AWAITING_EXECUTION renders QUEUED):
- approvals: QUEUED -> PENDING -> ATTESTED -> SETTLED | REJECTED
- decisions: PROPOSED -> ACCEPTED -> SUPERSEDED
- runs:      RUNNING -> DONE | FAILED
- [ SIMULATED ] always dashed border, never animates.
"In progress" and "success" are not states — name the transition.

### Voice (board 04)
CITED — every claim carries a mechanism or is cut. PLAIN — no "leverage",
"unlock", "seamless". SIGNED — promise only what the mechanism delivers.

### Simulation disclosure
`[SIMULATED]` artifacts: dashed `consul-muted` border, mono tag, never
animate. Edge flow animation allowed only while a user-initiated run is
actively playing (`.edge-flow--live`).

### Never-say copy (board 00 L3)
"AI-powered", "autonomous cofounder", "secure by design" are banned claims —
name the mechanism instead (run id + citations, inspectable workforce,
dual-sig/hash-chain/local-first). Internal agent/device identifiers keep
their names; marketing prose does not.

### Templates (board 10)
Night = screens, day = documents — never mix registers on one surface.
Certificates carry the Countersign seal in INK register (`tone="day"`),
both signatories, and the hash chain. OG card spec lives in
`app/opengraph-image.tsx` (1200×630, mark + tagline + one proof line,
dashed [SIMULATED], mono footer — no gradients, mockups, or people).
