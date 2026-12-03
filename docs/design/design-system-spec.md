# Design System Specification — Consul

Source of truth: Paper file `01M7WNTK8H4ARFAEGSBVM306D6` ("Consul — Brand Identity Kit", REV B), mirrored into `apps/web/brand/tokens.json`. This document is the engineering-readable contract; tokens.json is the machine-readable hand-off.

## Registers

One register everywhere — warm paper instrument:
- **Paper register** — product, site, and documents all share the same warm
  paper ground `#F7F5F0`, white surfaces `#FFFFFF`, ink `#1B1A17`, and the
  lifecycle hue contract at paper-safe values. `consul-paper-*` and
  `consul-day-*` are aliases/text-safe variants of the same tokens, never a
  parallel palette.

"Dark surfaces inside the instrument" is a NEVER.

## Color — the hue contract

> "Color is the vault lifecycle, never decoration." (board 02)

| Token | Value | Meaning — RESERVED |
|---|---|---|
| `attested` | `#1F3FA0` (blue-800) | Signed, verified, cited. Only when a signature or citation actually exists. Also the mark's color. Text-safe variant `#1F3FA0`. |
| `pending` | `#E8490F` (orange-600) | Queued for a second key. Warning state = unsigned. Text-safe variant `#B8370B`. |
| `rejected` | `#C73E1D` (red-700) | Denied signature, failed check, breached covenant. Red only means REJECTED. Text-safe variant `#9C2F15`. |
| `settled` | `#1B7F4E` (green-700) | Both signatures in, executed, chain verified. Terminal state. Text-safe variant `#187246`. |
| `agent` | `#1B1A17` (ink) | **Identity, never state.** Agent sigils, workforce surfaces, delegation edges — WHO, never WHAT. Monogram ink, not a hue. |

Rules: never a semantic hue as decoration; never two semantics in one element; never gradients (states are discrete); `[ SIMULATED ]` = dashed border, never animates.

### Paper ramp (single register)

`void/ground/paper #F7F5F0` → `panel #FFFFFF` → `raised #ECE8DF` → `hairline #DEDACF` · `grid #E7E3D8` · text: `muted #6B6459`, `secondary #6B6459`, `ink #1B1A17`

### Surface map (board 08)

- sidebar → `ground` + hairline nav, attested-blue active edge
- panels → `#FFFFFF` stat tiles, queue rows on `#F7F5F0`
- insets → `#ECE8DF` code, hash chains, terminal
- agent presence → ink sigils + mono labels; semantic tags carry state

## Typography

| Role | Family | Weight | Use |
|---|---|---|---|
| Display | Space Grotesk | 700 | Section titles, page headers only |
| Body | Instrument Sans | 400–600 | Prose, labels, nav |
| Data | JetBrains Mono | 400–700 | Money, counts, hashes, run ids, state tags, code |

Fonts are vendored woff2 in `apps/web/public/fonts/` (offline-safe, unicode-range gated). Latin + extended subsets.

## UI grammar (board 08 + attestation console)

- **States are bracketed mono tags** — `[ PENDING ]`, `[ ATTESTED ]`, `[ SETTLED ]`, `[ REJECTED ]`, `[ SIMULATED ]`. A state must read in text; dot-colors alone are banned.
- **Provenance rides every row** — a hash, a run id, or a file path. No orphan numbers.
- **Money and counts are mono.** Prose is Instrument. Grotesk only at section level.
- **Primary action** = filled attested-blue; **secondary** = hairline. Red only means REJECTED.
- Sidebar footer carries workspace context (`ORG: <name>` · `provider: <mode>`).

## Component conventions

- `cds-*` classes (Consul Design System) implement the kit in `app/globals.css`; semantic classes like `cds-tag--rejected` map lifecycle states.
- Nav (spec board): Overview → Workforce → Vault → Decisions → Brain → Venture. Current implementation has drifted (21 routes) — see ux-remediation-plan.md for the consolidation proposal.
- Icon/sigil system: `apps/web/brand/sigil-*.svg` + `generate-sigils.mjs` — two-letter agent sigils in ink.

## Non-negotiables (from board 05 governance)

1. Hue contract unbroken — no state color used decoratively.
2. `[SIMULATED]` tagged wherever output isn't real.
3. Voice: cited, plain, signed.
4. Every text/ground pair passes AA on paper.
5. REV bumps: hue-contract change = REV+1; shared elements REV in both Consul and OpsGraph files or neither.

## Foundation decision

Keep the existing `cds-*` custom CSS + Tailwind utilities on the vendored token set — it already implements the kit faithfully and switching to Radix/shadcn would churn 21 pages for no compliance gain. **Additions needed** (Phase 2): headless primitives for dialogs/menus/command-palette (Radix primitives, styled to kit), a11y pass (focus rings, aria), responsive rules (kit is 1440px desktop-first; mobile artboard exists at 09).
