import { defineConfig } from 'steiger'
import fsd from '@feature-sliced/steiger-plugin'

// Enforces Feature-Sliced Design boundaries inside the framework: layers may only import from
// layers below them (app -> pages -> widgets -> features -> entities -> shared), and slices must
// expose a public API (index.ts) instead of being reached into directly. Identical to the
// application's steiger.config.ts by design (see docs/FRAMEWORK_SPLIT_PLAN.md).
// @feature-sliced/steiger-plugin's `configs.recommended` type doesn't structurally line up with
// steiger's own `Config` parameter type (resolves to `any[]` at the spread site below) - a
// 3rd-party type-definition gap, not a real unsafe value; this file is itself covered by
// pnpm typecheck/lint:fsd, which would catch an actual FSD misconfiguration.
// eslint-disable-next-line @typescript-eslint/no-unsafe-argument
export default defineConfig([
  // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
  ...fsd.configs.recommended,
  {
    files: ['./src/shared/**'],
    rules: {
      // shared/ui, shared/lib etc. are grouped by purpose, not by slice - no per-slice public API needed
      'fsd/public-api': 'off',
    },
  },
  {
    // Deliberate: pages in this project are intentionally flat
    // (index.tsx + Skeleton.tsx + *.test.tsx, no ui/ segment folder) so that
    // `pnpm gen:page` and the test-enforcement script can rely on a fixed,
    // simple shape. See README.md - "Adding a new page".
    files: ['./src/pages/**'],
    rules: {
      'fsd/no-segmentless-slices': 'off',
    },
  },
  {
    // A fresh scaffold will always have features with a single consumer at
    // first (e.g. language-switch used only from AppHeader); this heuristic
    // would otherwise nag on every newly-added feature.
    rules: {
      'fsd/insignificant-slice': 'off',
    },
  },
])
