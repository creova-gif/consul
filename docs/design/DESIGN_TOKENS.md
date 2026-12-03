# CDS Design Tokens — Consul Design System v1.0

Single authoritative token set — one paper register across product, site,
and documents. Values were extracted from the approved Paper file
`01M7WNTK8H4ARFAEGSBVM306D6` (REV B, board 02 — Color).

Machine-readable source of truth: `apps/web/brand/tokens.json`.
CSS binding: `apps/web/app/globals.css` (`--consul-*`).
Tailwind binding: `apps/web/tailwind.config.js` (`consul.*`).

## Paper register — surfaces

| Token | CSS var | Value | Role |
|---|---|---|---|
| `consul-void` | `--consul-void` | `#F7F5F0` | Root viewport (warm paper) |
| `consul-ground` | `--consul-ground` | `#F7F5F0` | Navigation, side rails |
| `consul-panel` | `--consul-panel` | `#FFFFFF` | Cards, modals, palette |
| `consul-raised` | `--consul-raised` | `#ECE8DF` | Inputs, dropdowns, sunk wells |
| `consul-hairline` | `--consul-hairline` | `#DEDACF` | Borders, dividers |
| `consul-grid` | `--consul-grid` | `#E7E3D8` | Engineering grid lines |

## Ink ramp

| Token | Value | Role |
|---|---|---|
| `consul-muted` | `#6B6459` | Captions, inactive labels |
| `consul-secondary` | `#6B6459` | Secondary text (same warm gray as muted) |
| `consul-ink` | `#1B1A17` | Primary text, display ink |

## Lifecycle semantics — THE CONTRACT

| Token | Value | Contract |
|---|---|---|
| `consul-attested` | `#1F3FA0` | Signed / verified / cited — only when proof exists |
| `consul-pending` | `#E8490F` | Queued for signature — unsigned, not "warning" |
| `consul-rejected` | `#C73E1D` | Denied / failed / breached |
| `consul-settled` | `#1B7F4E` | Fully signed + executed — terminal state |

Text-safe variants for small text on paper (`consul-paper-*-text` /
`day-*`): attested `#1F3FA0`, pending `#B8370B`, rejected `#9C2F15`,
settled `#187246`.

NEVER: semantic hue as decoration · two semantics in one element ·
gradients on state · dark surfaces inside the instrument.

## Identity hue

| Token | Value | Contract |
|---|---|---|
| `consul-agent` | `#1B1A17` | Agent identity (WHO) — sigils, workforce surfaces, delegation edges. Ink, never a status. |
| `consul-agent-ink` | `#1B1A17` | Agent monogram text — same ink |

Agent identity is typographic (mono monogram in an ink hairline square),
not chromatic — indigo was folded into ink so identity never competes
with the lifecycle contract.

## Paper aliases (`consul-paper-*`)

Same roles, same values — aliases of the single register for the brandkit
surface and paper-register components. NOT a parallel palette.
`consul-paper-*-text` carries the text-safe semantic variants above.

## Day register — documents

`consul-day-*` exists only for certificate/document tone
(`app/certificate/`): `day-paper #F7F5F0`, `day-ink #1B1A17`, and the
text-safe semantic variants. Same paper family — documents never leave
the register.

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

## CDS-derived rules

### Data-visualization palette
The Paper kit defines no categorical dataviz palette. Rule: categorical
series differentiate on the **neutral ramp only** — `ink #1B1A17`,
`muted #6B6459`, `hairline/grid` for baselines. Reserved hues never
carry data: a breach bar earns `rejected` only when the datum IS a
rejection/breach state. Agent-derived series use `agent` ink (identity,
not state). Implemented in RadialSpeedometer, RevenueAreaChart,
OverviewDonutCard, EqualizerBarChart, MetricSparklineTile, AiInsightsCard.

### Interactive accent (board 08 — PRODUCT UI)
"Primary action is filled attested-blue; secondary is hairline."
`attested` is the brand's action hue AND its state hue: every primary
CTA renders `bg-consul-attested text-white`; secondary actions are
hairline outline buttons. Agent-affordance actions render `bg-consul-agent`
ink — the WHO axis. Hover/focus affordances otherwise shift on the
neutral ramp (`hairline → muted`, `muted → ink`). Attested blue is still
never decorative: it is allowed on primary actions, true attestation
markers, focus rings, and the sidebar active-nav edge — nowhere else.

### State tags (board 08)
States render as bracketed mono tags `[ STATE ]` — "a state must read in
text", never dot-colours alone. `.cds-tag` + `.cds-tag--{state}` in
globals.css emits the brackets via pseudo-elements and a thin state-hue
border on transparent bg; `components/cds/StateTag.tsx` wraps it for new
code. Legacy `bg-{hue}/10` fill chips were migrated in bulk.

### Documents & certificates
Certificates carry the Countersign seal (`tone="day"` → ink register),
both signatories, and the hash chain. Day tokens are text-safe semantic
variants of the same palette — documents stay inside the register.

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

### OG card
Spec lives in `app/opengraph-image.tsx` (1200×630, mark + tagline + one
proof line, dashed [SIMULATED], mono footer — no gradients, mockups, or
people) on the paper register.
