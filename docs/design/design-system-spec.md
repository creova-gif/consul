# Design System Specification — Consul

Source of truth: Paper file `01M7WNTK8H4ARFAEGSBVM306D6` ("Consul — Brand Identity Kit", REV A · 2026-11), mirrored into `apps/web/brand/tokens.json`. This document is the engineering-readable contract; tokens.json is the machine-readable hand-off.

## Registers

Two surfaces, never mixed:
- **Night register** — the product instrument (dashboard, vault, workforce). Obsidian ramp only.
- **Day register** — documents only (certificates, exports, printed artifacts). Paper `#F7F5F0` ground, ink `#1B1A17`, same hue contract at ink-depth values.

"Light surfaces inside the instrument" is a NEVER.

## Color — the hue contract

> "Color is the vault lifecycle, never decoration." (board 02)

| Token | Value | Meaning — RESERVED |
|---|---|---|
| `attested` | `#22D3EE` (cyan-400) | Signed, verified, cited. Only when a signature or citation actually exists. Also the mark's color. |
| `pending` | `#F59E0B` (amber-500) | Queued for a second key. Warning state = unsigned. |
| `rejected` | `#FB7185` (rose-400) | Denied signature, failed check, breached covenant. Red only means REJECTED. |
| `settled` | `#34D399` (emerald-400) | Both signatures in, executed, chain verified. Terminal state. |
| `agent` | `#6366F1` (indigo) | **Identity, never state.** Agent sigils, workforce surfaces, delegation edges — WHO, never WHAT. `agentInk` `#A5B4FC` for text-on-dark. |

Rules: never a semantic hue as decoration; never two semantics in one element; never gradients (states are discrete); `[ SIMULATED ]` = dashed border, never animates.

### Obsidian ramp (night register)

`void #08090D` → `ground #0B0D12` → `panel #12151D` → `raised #1A1E28` → `hairline #23262F` · text: `muted #8A8D98`, `secondary #C9CBD4`, `ink #F2F1EC`

### Surface map (board 08)

- sidebar → `void` + hairline nav, cyan active edge
- panels → `#12151D` stat tiles, queue rows
- insets → `#08090D` code, hash chains, terminal
- agent presence → indigo sigils + `agentInk` labels; semantic tags carry state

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
- **Primary action** = filled cyan (attested); **secondary** = hairline. Red only means REJECTED.
- Sidebar footer carries workspace context (`ORG: <name>` · `provider: <mode>`).

## Component conventions

- `cds-*` classes (Consul Design System) implement the kit in `app/globals.css`; semantic classes like `cds-tag--rejected` map lifecycle states.
- Nav (spec board): Overview → Workforce → Vault → Decisions → Brain → Venture. Current implementation has drifted (21 routes) — see ux-remediation-plan.md for the consolidation proposal.
- Icon/sigil system: `apps/web/brand/sigil-*.svg` + `generate-sigils.mjs` — two-letter agent sigils in indigo.

## Non-negotiables (from board 05 governance)

1. Hue contract unbroken — no state color used decoratively.
2. `[SIMULATED]` tagged wherever output isn't real.
3. Voice: cited, plain, signed.
4. Every text/ground pair passes AA on obsidian.
5. REV bumps: hue-contract change = REV+1; shared elements REV in both Consul and OpsGraph files or neither.

## Foundation decision

Keep the existing `cds-*` custom CSS + Tailwind utilities on the vendored token set — it already implements the kit faithfully and switching to Radix/shadcn would churn 21 pages for no compliance gain. **Additions needed** (Phase 2): headless primitives for dialogs/menus/command-palette (Radix primitives, styled to kit), a11y pass (focus rings, aria), responsive rules (kit is 1440px desktop-first; mobile artboard exists at 09).
