# Approved Paper Reference

Canonical visual source of truth for Consul. Reconciled against the
implementation on **2026-11-27** (baseline commit `7eff5c5`).

## File

| Field | Value |
|---|---|
| File | Consul — Brand Identity Kit |
| URL | https://app.paper.design/file/01M7WNTK8H4ARFAEGSBVM306D6/p-1-0 |
| File ID | `01M7WNTK8H4ARFAEGSBVM306D6` |
| Page | `p-1-0` (Page 1 — brand system); `p-2-0`, `p-3-0` hold product application boards |
| Revision | REV B (printed on every artboard) |
| Token content hash | `1f4fff7d` (Paper MCP `get_basic_info`) |
| Exported tokens | none — values extracted from node computed styles |

## Artboard inventory (11)

| ID | Name | Role | Extracted |
|---|---|---|---|
| `1-0` | 00 — Position | Brand positioning | ✅ screenshot |
| `24-0` | 01 — Mark | Logo / countersign seal | ✅ screenshot |
| `43-0` | 02 — Color | **Token palette + hue contract** | ✅ computed styles + screenshot |
| `5S-0` | 03 — Type | **Type roles + scale** | ✅ screenshot |
| `6S-0` | 04 — Language | Voice and naming | ✅ screenshot |
| `83-0` | 05 — Governance | Usage governance | ✅ screenshot |
| `95-0` | 06 — Agents | **Agent sigil + identity hue** | ✅ screenshot |
| `AZ-0` | 07 — Website | Marketing direction | ✅ screenshot |
| `CW-0` | 08 — Product UI | Product surface direction | ✅ screenshot |
| `FC-0` | 09 — Mobile | Mobile direction | ✅ screenshot |
| `HN-0` | 10 — Templates | **Day-register documents + OG card** | ✅ screenshot |

All 11 boards were node-inspected and their rules applied app-wide (see `DESIGN_MANIFEST.json`).
2x PNG exports of every board live in `docs/evidence/paper-reference/` (`00_position.png` … `10_templates.png`).

## Binding rules read directly from the boards

From **02 — Color** ("THE CONTRACT — color is the vault lifecycle, never
decoration"):

- `ATTESTED` `#1F3FA0` — signed, verified, cited. The mark's own color;
  used only when a signature or citation actually exists.
- `PENDING` `#E8490F` — queued for a second key. Never means warning;
  means unsigned.
- `REJECTED` `#C73E1D` — denied signature, failed check, breached
  covenant. Reserved; earns its appearance.
- `SETTLED` `#1B7F4E` — both signatures in, transaction executed, chain
  verified. The terminal state.

NEVER (verbatim rules): a semantic hue as a decorative accent · two
semantics in one element · gradients (states are discrete, the ledger
doesn't blend) · dark surfaces inside the instrument (the kit is
light-only paper).

From **06 — Agents**:

- `AGENT` `#1B1A17` — ink marks identity (WHO), never WHAT STATE.
- Sigil: two-letter mono monogram, ink hairline, square; deterministic
  from the agent's role — never a face, mascot, or generated avatar.
- Running agent = ink + a semantic status tag, never ink-as-status.
- Presence pulse only while a run is live (200ms ease, respects
  reduced-motion).
- Permission tier is always on the dossier; `[SIMULATED]` tags are part
  of the honest record.

From **03 — Type**:

- DISPLAY — Space Grotesk 700: headers, wordmark, page titles;
  -0.02em tracking, 1.05–1.15 leading, never below 24px, never italic.
- BODY — Instrument Sans 400/600: 13–16px, 1.45–1.6 leading,
  `#1B1A17` on paper, ≤72 chars/line, italics for quotes only.
- DATA — JetBrains Mono 400–700: labels, ids, hashes, statuses,
  citations — "if a machine could have written it, mono carries it."
- Scale: 32 · 24 · 18 · 15 · 13 · 11(mono) · 10(label).
- NEVER: a fourth family; mono for prose or Grotesk for data;
  decorative tracking on body.

From **10 — Templates**:

- One register — screens and documents share the paper surface; day tokens
  are text-safe variants of the same palette.
- Settlement certificates use paper `#F7F5F0`, ink mono, countersign
  seal in ink — a document that can't prove itself isn't one.
- Social/OG cards: mark + tagline + one proof line. No gradients, no
  device mockups, no people.
