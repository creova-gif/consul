# Consul Design System — Canonical Specification

> **Version:** 3.0.0 (paper register — supersedes night/day split)
> **Status:** Reconciled with approved Paper kit — REV B
> **Visual source of truth:** Paper file `01M7WNTK8H4ARFAEGSBVM306D6` (Consul — Brand Identity Kit, REV B)
> **Machine tokens:** `apps/web/brand/tokens.json` · `apps/web/app/globals.css` · `apps/web/tailwind.config.js`
> **Governance set:** `docs/design/` — APPROVED_PAPER_REFERENCE · DESIGN_TOKENS · DESIGN_MANIFEST.json · DESIGN_CHANGE_POLICY

---

## 1. Philosophy

Consul is a sovereign operating system and agentic co-founder for companies of
one. Three tenets:

1. **Density over airiness** — founders read run-rate, covenant status, and
   agent logs side by side. Bloomberg/Linear density, not consumer SaaS.
2. **Deterministic state transparency** — every number discloses provenance:
   local deterministic engine, hosted frontier reasoning, or explicit
   `[SIMULATED]`. Nothing masquerades.
3. **Inspectability** — agents are Markdown files you can read, diff, and sign.
   The UI renders them as monogram sigils — documents, not personas.

## 2. The Color Contract

> "Color is the vault lifecycle, never decoration." — board 02

### Paper ramp — one register, all surfaces

| Token | Value | Role |
|---|---|---|
| `consul-void` | `#F7F5F0` | Root viewport (warm paper) |
| `consul-ground` | `#F7F5F0` | Nav, side rails |
| `consul-panel` | `#FFFFFF` | Cards, modals, palette |
| `consul-raised` | `#ECE8DF` | Inputs, sunk wells, hover |
| `consul-hairline` | `#DEDACF` | Borders, dividers |
| `consul-grid` | `#E7E3D8` | Engineering grid lines |
| `consul-muted` | `#6B6459` | Captions, inactive |
| `consul-secondary` | `#6B6459` | Secondary text |
| `consul-ink` | `#1B1A17` | Primary text |

### Lifecycle semantics — reserved words

| Token | Value | Means | Never means |
|---|---|---|---|
| `consul-attested` | `#1F3FA0` | Signed, verified, cited | "primary accent", decoration |
| `consul-pending` | `#E8490F` | Queued for signature | "warning" |
| `consul-rejected` | `#C73E1D` | Denied, failed, breached | "danger styling" |
| `consul-settled` | `#1B7F4E` | Signed + executed — terminal | "success styling" |
| `consul-agent` | `#1B1A17` | WHO — agent identity | WHAT STATE |

Text-safe semantic variants for small text on paper: `#1F3FA0`,
`#B8370B`, `#9C2F15`, `#187246` (attested/pending/rejected/settled).

### NEVER (verbatim from board 02)

- A semantic hue as a decorative accent — if it's blue, it must be attested.
- Two semantics in one element — a pending item isn't red because it's late.
- Gradients — states are discrete, the ledger doesn't blend.
- Dark surfaces inside the instrument — the kit is light-only paper.

## 3. Documents

Settlement certificates stay inside the same register: `day-paper #F7F5F0`,
`day-ink #1B1A17`, and the text-safe semantic variants. There is no second
palette — `consul-paper-*` and `consul-day-*` are aliases/variants of the
single token set.

## 4. Typography (board 03)

| Role | Family | Weights | Use |
|---|---|---|---|
| Display | Space Grotesk | 700 | headers, wordmark, page titles — -0.02em, never italic, never <24px |
| Body | Instrument Sans | 400/600 | 13–16px, 1.45–1.6 leading, `#1B1A17` on paper, ≤72 chars/line |
| Data | JetBrains Mono | 400–700 | labels, ids, hashes, statuses, citations — "if a machine could have written it, mono carries it" |

Scale: 32 · 24 · 18 · 15 · 13 · 11(mono) · 10(label).
Faces vendored in `apps/web/public/fonts/` (latin subset) — renders offline.
NEVER: a fourth family; mono for prose or Grotesk for data; decorative tracking
on body.

## 5. Agents (board 06)

- Ink `#1B1A17` = identity (WHO). Agent state still uses the four lifecycle
  hues — a running agent is ink + a status tag, never ink-as-status.
- Sigil: two-letter monogram, ink hairline, square, deterministic from role.
- Presence: hairline idle → ink fill at 8% delegated → pulse only while a
  run is live (200ms ease, respects reduced-motion).
- NEVER: illustrated characters, faces, robot mascots, emoji avatars;
  personality copy that humanizes ("she's thinking" → say "run in progress");
  hidden capability — permission tier is always on the dossier.
- `[SIMULATED]` = dashed border, never animates.

## 6. Accessibility & motion

- Focus: `outline: 2px solid var(--consul-attested); outline-offset: 2px` on
  `*:focus-visible`.
- `prefers-reduced-motion`: global 0.01ms override in globals.css.
- Contrast re-verified against final tokens (see `docs/design/` audits) —
  semantic text pairs use the text-safe variants on `panel`/`void` surfaces;
  body text `#1B1A17` on `#F7F5F0` exceeds 14:1.

## 7. Navigation & shell

4 hubs in the global shell: **Executive Suite** (`/dashboard/workforce`),
**Validation & PMF** (`/dashboard/validation`), **Treasury & Covenants**
(`/dashboard/covenants`), **Connected Rails** (`/dashboard/integrations`).
Deep navigation via `⌘K` command palette; keyboard-first throughout.
Note: earlier docs referenced `/dashboard/treasury` — the implemented route
is `/dashboard/covenants` (documentation corrected).

## 8. Known deviations

Tracked in `docs/design/DESIGN_MANIFEST.json → knownDeviations`. Currently:
legacy chart components migrated to the paper register; day-semantic values
are text-safe variants of the single palette.

## 9. Change control

`docs/design/DESIGN_CHANGE_POLICY.md`. Short version: tokens and type are
approved-Paper-bound; new semantics must serve their contract state; every
frontend change reports its evidence. Agents must read this file and
`docs/design/DESIGN_CHANGE_POLICY.md` before modifying `apps/web`.
