---
decided: 2026-09-01
---

# Composite existing brand colors to clear WCAG AA contrast, instead of introducing a new hue

## Context and Problem Statement

Three semantic tokens, checked against their paired foreground/background by the `@axe-core/
playwright` e2e suite, fell just under WCAG AA's 4.5:1 minimum using the plain brand-palette value
that would otherwise have been the obvious choice: light-mode `--muted-foreground` on
`--brand-dark-gray` (4.24:1), light-mode `--primary` on `--brand-attention-dark` (4.42:1), and
dark-mode `--destructive` on `--brand-signal-error-dark-bg` (3.91:1, caught only once dark became
the default theme and the ui-components page started getting scanned dark for the first time). Each
was found via a real page (the login submit button; the ui-components showcase), not by auditing
the palette in the abstract.

## Considered Options

- Introduce a new, purpose-built colour for each failing token, chosen for contrast alone
- Darken/lighten the existing palette value with a flat percentage adjustment until it clears AA
- Composite two already-existing brand colors together, keeping the result visually the same hue

## Decision Outcome

Chosen, per token: **composite two already-existing brand colors** rather than add a new hue to the
palette or blindly darken one value.

- `--muted-foreground` (light): `--brand-structure-silver` instead of `--brand-dark-gray` —
  clears 8.14:1, and is already an existing framework color rather than a new one.
- `--primary` (light): `#0075aa`, `--brand-attention-dark` (`#007db3`) composited with ~8%
  `--brand-primary` navy — both already-existing brand colors, no new hue — clearing 4.91:1 while
  staying visually the same cyan.
- `--destructive` (dark): `#de0028`, blending `--brand-signal-error-dark-bg` (`#fc002e`) with
  ~40% `--brand-signal-error` — the two existing brand reds — clearing 4.90:1 while staying visually
  the same red.

A new purpose-built colour was rejected because it would introduce a hue the brand palette doesn't
otherwise carry, for a problem the existing palette already had the ingredients to solve. A flat
percentage darken/lighten was rejected as arbitrary — it optimizes for a contrast ratio number
without reference to any other value already in the palette, where a composite of two existing
colors stays anchored to brand values a designer actually chose.

## Consequences

- Good: all three tokens clear WCAG AA comfortably, verified by the same axe suite that caught the
  failures, and the palette gains no new colors — every fix reuses ingredients that already existed.
- Good: each fix stays visually near-identical to the original intent (same cyan, same red, same
  silver-gray family), so the contrast fix reads as invisible polish rather than a visible palette
  change.
- Bad: the composite values (`#0075aa`, `#de0028`) are themselves new literal hex values in
  `theme.css`, derived by blend rather than named in the source brand palette — a future palette
  audit has to know they're composites of two brand colors, not a third independent one, or it may
  try to "clean them up" into a raw palette reference and reintroduce the contrast failure.
