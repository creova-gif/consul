# Consul Design Change Policy

Governing rule: **the approved Paper kit determines the visual design;
the repository determines functional behavior; CDS connects both.**
No agent may silently reinterpret the kit.

## Authority order

1. Security, privacy, accessibility, data-integrity requirements.
2. Explicitly approved product/design decisions (user sign-off).
3. Approved Paper file `01M7WNTK8H4ARFAEGSBVM306D6` (visual truth).
4. Existing repository (functional truth).
5. CDS-derived patterns for states/components Paper doesn't cover —
   must be labeled `CDS-derived` and listed in DESIGN_MANIFEST.json
   `knownDeviations`.

## Binding contracts (from the boards — non-negotiable)

- Lifecycle hues are reserved words: `#1F3FA0`=attested, `#E8490F`=pending,
  `#C73E1D`=rejected, `#1B7F4E`=settled, `#1B1A17`=agent-identity.
  Never decoration, never swapped, never two semantics in one element.
- No gradients on state. States are discrete; the ledger doesn't blend.
- One paper register — screens and documents share it; `day-*`/`paper-*`
  tokens are aliases and text-safe variants, never a second palette.
- Agents render as deterministic monogram sigils — never faces,
  mascots, or generated avatars.
- `[SIMULATED]` artifacts use dashed borders and never animate.
- Type roles don't swap: Grotesk=display, Instrument Sans=body,
  JetBrains Mono=data.

## Change classes

| Class | Examples | Gate |
|---|---|---|
| Token change | any `--consul-*` value, font, spacing scale | Requires updated Paper board OR explicit user approval; all four sync points in one PR |
| Semantic usage | applying a lifecycle hue somewhere new | Must serve its contract state; reviewer verifies the NEVER rules |
| CDS-derived addition | new component/state Paper doesn't cover | Label CDS-derived + add to knownDeviations |
| Structural | shell, nav IA, page layout | Explicit user approval only |

## Required evidence on frontend PRs

- Files changed · Paper artboards referenced · tokens touched
- Functional behavior changed · before/after screenshots for material changes
- Test/build status · remaining deviations

## Anti-drift checklist for agents editing `apps/web`

1. No hex literals in TSX — use `consul-*` utilities.
2. No new CSS custom properties outside the `--consul-*`/`--font-cds-*` namespaces.
3. No palette adjectives for state (never `text-rose-500` meaning "error" — use `consul-rejected` for actual rejection states).
4. Don't weaken `[SIMULATED]`/provenance markers.
5. Don't change the vault's visual honesty contract (signed≠executed≠settled).
