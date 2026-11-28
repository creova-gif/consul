# Consul Design System — Canonical Specification

> **Version:** 2.0.0 (supersedes the pre-Paper 1.0 spec)
> **Status:** Reconciled with approved Paper kit — 2026-11-27
> **Visual source of truth:** Paper file `01M7WNTK8H4ARFAEGSBVM306D6` (Consul — Brand Identity Kit, REV A · 2026-11)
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

### Obsidian ramp (night register — all screens)

| Token | Value | Role |
|---|---|---|
| `consul-void` | `#08090D` | Root viewport |
| `consul-ground` | `#0B0D12` | Nav, side rails |
| `consul-panel` | `#12151D` | Cards, modals, palette |
| `consul-raised` | `#1A1E28` | Inputs, hover states |
| `consul-hairline` | `#23262F` | Borders, dividers |
| `consul-muted` | `#8A8D98` | Captions, inactive |
| `consul-secondary` | `#C9CBD4` | Body text |
| `consul-ink` | `#F2F1EC` | Primary text |

### Lifecycle semantics — reserved words

| Token | Value | Means | Never means |
|---|---|---|---|
| `consul-attested` | `#22D3EE` | Signed, verified, cited | "primary accent", decoration |
| `consul-pending` | `#F59E0B` | Queued for signature | "warning" |
| `consul-rejected` | `#FB7185` | Denied, failed, breached | "danger styling" |
| `consul-settled` | `#34D399` | Signed + executed — terminal | "success styling" |
| `consul-agent` | `#6366F1` | WHO — agent identity | WHAT STATE |

### NEVER (verbatim from board 02)

- A semantic hue as a decorative accent — if it's cyan, it must be attested.
- Two semantics in one element — a pending item isn't rose because it's late.
- Gradients — states are discrete, the ledger doesn't blend.
- Light surfaces inside the instrument — day register lives in documents only.

## 3. Day register — documents only

Settlement certificates and documents that leave the machine use the family
paper surface (board 10): `day-paper #F7F5F0`, `day-ink #1B1A17`, and ink-depth
semantic variants (`day-attested #0E7490`, `day-pending #B45309`,
`day-rejected #BE123C`, `day-settled #047857` — CDS-derived -700 depth for
paper contrast). Never mixed with the night register on one surface.

## 4. Typography (board 03)

| Role | Family | Weights | Use |
|---|---|---|---|
| Display | Space Grotesk | 700 | headers, wordmark, page titles — -0.02em, never italic, never <24px |
| Body | Instrument Sans | 400/600 | 13–16px, 1.45–1.6 leading, `#C9CBD4` on obsidian, ≤72 chars/line |
| Data | JetBrains Mono | 400–700 | labels, ids, hashes, statuses, citations — "if a machine could have written it, mono carries it" |

Scale: 32 · 24 · 18 · 15 · 13 · 11(mono) · 10(label).
Faces vendored in `apps/web/public/fonts/` (latin subset) — renders offline.
NEVER: a fourth family; mono for prose or Grotesk for data; decorative tracking
on body.

## 5. Agents (board 06)

- Indigo `#6366F1` = identity (WHO). Agent state still uses the four lifecycle
  hues — a running agent is indigo + a status tag, never indigo-as-status.
- Sigil: two-letter monogram, indigo hairline, square, deterministic from role.
- Presence: hairline idle → indigo fill at 8% delegated → pulse only while a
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
  semantic text pairs are used on `void`/`panel` surfaces at ≥7:1 for the
  lifecycle hues at their normal sizes; body text `#C9CBD4` on `#08090D` is
  13.9:1.

## 7. Navigation & shell

4 hubs in the global shell: **Executive Suite** (`/dashboard/workforce`),
**Validation & PMF** (`/dashboard/validation`), **Treasury & Covenants**
(`/dashboard/covenants`), **Connected Rails** (`/dashboard/integrations`).
Deep navigation via `⌘K` command palette; keyboard-first throughout.
Note: earlier docs referenced `/dashboard/treasury` — the implemented route
is `/dashboard/covenants` (documentation corrected).

## 8. Known deviations

Tracked in `docs/design/DESIGN_MANIFEST.json → knownDeviations`. Currently:
legacy chart components still carry the pre-Paper `.obsidian-card` sheen
(migration debt); day-semantic values and `consul-agent-ink` are labeled
CDS-derived pending design review.

## 9. Change control

`docs/design/DESIGN_CHANGE_POLICY.md`. Short version: tokens and type are
approved-Paper-bound; new semantics must serve their contract state; every
frontend change reports its evidence. Agents must read this file and
`docs/design/DESIGN_CHANGE_POLICY.md` before modifying `apps/web`.
