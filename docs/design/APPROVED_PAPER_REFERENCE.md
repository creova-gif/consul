# Approved Paper Reference

Canonical visual source of truth for Consul. Reconciled against the
implementation on **2026-11-27** (baseline commit `7eff5c5`).

## File

| Field | Value |
|---|---|
| File | Consul — Brand Identity Kit |
| URL | https://app.paper.design/file/01M7WNTK8H4ARFAEGSBVM306D6/p-1-0 |
| File ID | `01M7WNTK8H4ARFAEGSBVM306D6` |
| Page | `p-1-0` (Page 1 — only page in file) |
| Revision | REV A · 2026-11 (printed on every artboard) |
| Token content hash | `811c9dc5` (Paper MCP `get_basic_info`) |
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

- `ATTESTED` `#22D3EE` — signed, verified, cited. The mark's own color;
  used only when a signature or citation actually exists.
- `PENDING` `#F59E0B` — queued for a second key. Never means warning;
  means unsigned.
- `REJECTED` `#FB7185` — denied signature, failed check, breached
  covenant. Reserved; earns its appearance.
- `SETTLED` `#34D399` — both signatures in, transaction executed, chain
  verified. The terminal state.

NEVER (verbatim rules): a semantic hue as a decorative accent · two
semantics in one element · gradients (states are discrete, the ledger
doesn't blend) · light surfaces inside the instrument (day register lives
in documents only).

From **06 — Agents**:

- `AGENT` `#6366F1` — indigo marks identity (WHO), never WHAT STATE.
- Sigil: two-letter mono monogram, indigo hairline, square; deterministic
  from the agent's role — never a face, mascot, or generated avatar.
- Running agent = indigo + a semantic status tag, never indigo-as-status.
- Presence pulse only while a run is live (200ms ease, respects
  reduced-motion).
- Permission tier is always on the dossier; `[SIMULATED]` tags are part
  of the honest record.

From **03 — Type**:

- DISPLAY — Space Grotesk 700: headers, wordmark, page titles;
  -0.02em tracking, 1.05–1.15 leading, never below 24px, never italic.
- BODY — Instrument Sans 400/600: 13–16px, 1.45–1.6 leading,
  `#C9CBD4` on obsidian, ≤72 chars/line, italics for quotes only.
- DATA — JetBrains Mono 400–700: labels, ids, hashes, statuses,
  citations — "if a machine could have written it, mono carries it."
- Scale: 32 · 24 · 18 · 15 · 13 · 11(mono) · 10(label).
- NEVER: a fourth family; mono for prose or Grotesk for data;
  decorative tracking on body.

From **10 — Templates**:

- Night = screens, day = documents — never mix registers on one surface.
- Settlement certificates use day paper `#F7F5F0`, ink mono, countersign
  seal in ink — a document that can't prove itself isn't one.
- Social/OG cards: mark + tagline + one proof line. No gradients, no
  device mockups, no people.
