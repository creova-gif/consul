# UX Remediation Plan — Consul

Phase 2 output · 2026-11-30 · audit basis: Paper kit (`01M7WNTK8H4ARFAEGSBVM306D6`), `apps/web` source, `docs/design/design-system-spec.md`

## Audit verdict

The CDS system is **implemented faithfully and better-governed than most production apps** — tokens, fonts, hue contract, `cds-tag` language all real. This is *not* an unfinished AI dashboard; it is a credible instrument-grade console. Remediation is **surgical, not a redesign**: kill the remaining template/dishonesty residue, then extend the system for multiplayer + commercial surfaces.

## Findings & fixes

| # | Finding | Severity | Fix | Backlog |
|---|---|---|---|---|
| U1 | Covenants release button claimed a real escrow disbursement (local state only) | HIGH (dishonest) | `[DEMO]` tag + disclosure — **done this session** | B4 ✓ |
| U2 | Covenants ribbons/speedometer hardcoded, unlabeled | MED | `[DEMO DATA]` tags — **done**; long-term: wire to venture/covenant entities | B4 ✓ |
| U3 | Workforce skill editor: hardcoded list + cosmetic Save despite live `/orchestrator/skills` endpoints | HIGH | fetch+mutate via API; empty state per kit | B7 |
| U4 | Cofounder page ships demo `evalResult`/`standupResult`/`decisionLog` fallbacks that render regardless | HIGH | remove fallbacks; read live; kit empty-state | B8 |
| U5 | Ad-hoc `[DEMO DATA]` strings → inconsistent provenance language | MED | single `ProvenanceTag` component (live\|seed\|simulated\|demo) | B12 |
| U6 | Home page decorative DAG + `ARCHETYPES` static content marked `[SIMULATED]` — fine, but daily-briefing value is thin | MED | rebuild home as command center: condition, agent activity, unresolved decisions, next actions (per Paper "Attestation Queue" board) | B28 |
| U7 | No presence/comments UI anywhere (directive headline) | HIGH | session view: roster strip, bracketed role tags, comment thread under run events, handoff control — all mono/hairline aesthetic, no avatar balloons | B16–B19 UI |
| U8 | No onboarding: bootstrap→login→dashboard cliff | HIGH | create-company wizard, sample-company toggle, first-run checklist | B35 |
| U9 | No empty-state consistency audit; several pages show blank panels when API fails | MED | per-kit empty/loading/error spec on all 21 routes | B39-adjacent |
| U10 | Mobile/tablet unverified — console is desktop-first (acceptable per kit, but must be honest) | LOW | verify responsive breakpoints; document desktop-first stance | B39 |
| U11 | Command palette referenced in kit (⌘K pattern exists in "Website" board) but not implemented | MED | ⌘K palette: navigate, run agent, sign pending action | B28-adjacent |
| U12 | Marketing surface absent — and the product register (night) must NOT bleed onto marketing (day allowed) | MED | landing page in day register per kit | B37 |

## Design decisions locked

1. **No redesign.** Preserve night-register instrument aesthetic; extend tokens only where the kit already defines them (`dayRegister` for marketing/docs).
2. **Presence ≠ avatars-in-bubbles.** Roster = bracketed mono tags + hairline dividers, consistent with kit's state-tag language.
3. **Every artifact carries provenance** — the `ProvenanceTag` component is the single render path.
4. **Money/counts mono; semantic hues are vault-lifecycle only** — enforced in review checklist.
5. **Red = REJECTED only** — errors elsewhere use ink/secondary, not rose.

## Validation plan (Phase 7)

- Browser screenshots of all 21 routes against Paper reference boards (verify-consul harness exists).
- Task-based journeys: idea→validation; shared session with 2 roles; vault sign ceremony; onboarding wizard.
- axe accessibility pass on login, dashboard, vault, session view.
- Measure: steps + seconds for core journeys (recorded into `evaluations/`).
