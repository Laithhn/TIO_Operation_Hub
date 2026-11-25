---
decided: 2026-09-02
---

# Storybook lives in this repo, as an isolated `storybook/` pnpm workspace sub-package

## Context and Problem Statement

`src/pages/ui-components/index.tsx` was the only component documentation for `shared/ui`: a
1,500-line hand-written page with 43 inline `<ShowcaseSection>` blocks covering roughly 35 of
`shared/ui`'s 63 modules, no prop tables, and no per-prop states. The V1.16.6 prop-documentation
convention already requires a JSDoc comment on every exported `shared/ui` prop, on the stated
reasoning that "the prop type _is_ the framework's documentation for its consumers" — but nothing
rendered that JSDoc anywhere. Storybook's autodocs turns that JSDoc into a live prop table next to
an interactive component; it is the missing renderer for a convention this repo already follows.

The question was not just "should this framework use Storybook" but specifically where it should
live, given two constraints unique to this package:

- It is consumed **from source**, at an exact version pin (`workspace:x.y.z`), by applications that
  also carry it as a git submodule — the same requirement `docs/decisions/pnpm-exec-nested-checkout-trap.md`
  already documents.
- one-web's own `pnpm-workspace.yaml` lists `framework` as a workspace package, so **this
  package's `devDependencies` install into the application's root `node_modules` too**.

## Considered Options

- A separate Storybook repository, consuming `@vitip/web-framework` like an application would
- In-repo, Storybook added to the root `package.json`'s `devDependencies`, stories colocated next
  to their components in `src/shared/ui/`
- In-repo, an isolated `storybook/` pnpm workspace sub-package with its own `package.json`
  (chosen)
- No Storybook — invest further in `pages/ui-components` instead

## Decision Outcome

Chosen: **an isolated `storybook/` sub-package, added to this repo's own `pnpm-workspace.yaml`
`packages` list and nowhere else.**

**Why not a separate repo.** Apps pin `workspace:x.y.z` and every change here bumps the version
(`scripts/check-version-bump.ts` enforces a matching README row per commit). A separate Storybook
repo would just be another consumer pinning that version — its stories would lag every bump,
recreating the exact "the showcase only shows what someone thought to add" gap Storybook exists to
close. It would also need the framework as a submodule of its own (the package is `private: true`
and unpublished) and would duplicate the whole toolchain and preview environment (`global.css`, the
`data-theme` dark mechanism, `DirectionProvider`, `TooltipProvider`, `Toaster`, `initI18n`) — a copy
that rots the next time `theme.css` changes. In-repo, that preview environment is an import.

**Why not root `devDependencies`.** one-web's `pnpm-workspace.yaml` lists `framework` as a
workspace package, so anything in this package's `devDependencies` installs into the application's
`node_modules` too. Storybook's tree would then be downloaded by every application install and every
run of one-web's pipeline (which is, today, the framework's real gate — this repo's own
`azure-pipelines.yml` is written but dormant; zero tags exist locally or on `origin`).

**Why the isolated sub-package, not just "somewhere else in this repo".** Listing `storybook` in
`pnpm-workspace.yaml`'s `packages` (root's own package is always an implicit workspace project,
with or without a `packages` list — confirmed against pnpm's docs) makes it a _separate_ pnpm
project with its own `node_modules`, `package.json`, and dependency graph. one-web's own workspace
file has no entry for `framework/storybook`, so pnpm never reads its `package.json` and never
resolves, downloads, or links a single one of its dependencies — verified directly: `pnpm install
--frozen-lockfile` from one-web's root after adding `storybook/` left one-web's `node_modules`
completely free of every Storybook package, and `pnpm ls -r react --depth 0` at the framework root
shows the root project and `storybook/` both resolving to the identical `react@19.2.8`. This is a
structurally stronger guarantee than a separate repository would give — the boundary is pnpm
workspace membership, not a repository boundary, and it costs no toolchain duplication.

**Why not skip Storybook.** `pages/ui-components` demonstrates whatever someone thought to add a
demo for and has no prop tables; the JSDoc convention already exists with nothing rendering it.

## Consequence forced by the choice: stories are not colocated in `src/`

A `src/shared/ui/Button.stories.tsx` would `import type { Meta } from '@storybook/react-vite'`; in
the nested `framework/` checkout (inside an application) those packages are not installed, so
`pnpm typecheck` and `pnpm lint` — run inside one-web's pipeline via `verify:framework` — would fail
to resolve them. Stories live under `storybook/stories/` instead and import the framework only
through its public `exports` map (`@vitip/web-framework/ui`, `/config`, `/i18n`), enforced by a
`no-restricted-imports` rule in `storybook/eslint.config.js` banning `@/` (which additionally isn't
resolvable there — this project has no `@/*` tsconfig path for its own files, only a narrower one
described below for typechecking the framework's transitively-pulled-in source).

This buys the main payoff of the whole design: **the existing root gate needed almost no changes.**
`coverage.include: ['src/**/*.{ts,tsx}']` never sees `storybook/`; `sonar.sources=src` never scans
it; `steiger ./src` never walks it; the root ESLint config's `react-refresh/only-export-components`
and `i18next/no-literal-string` rules (which a colocated CSF file exporting `meta` + named stories
would trip) never apply to it. Stories importing only via the exports map also stand as a live check
that the public API is complete.

The one place this _did_ require a real root-config change, discovered empirically rather than
predicted: **`knip` auto-discovers every `pnpm-workspace.yaml` package and applies its own default
scan to any one its own config doesn't know about — and there is no config-file way to suppress
this** (confirmed against knip's docs: `pnpm-workspace.yaml`'s `packages` entries are always folded
into knip's analysis, even when an explicit `knip.json` `workspaces` map is present and omits that
package). The fix is a CLI flag, not a config key: the root `"knip"` script became
`"knip --workspace ."`, positively selecting only the root project. Everything else in `pnpm verify`
— `typecheck`, `lint`, `lint:fsd`, `test:enforce-pages`, `check-theme-tokens`,
`check-i18n-parity`, `test:coverage` — needed zero changes, confirmed by running the full gate
before and after this addition.

## Mechanics worth recording so they are not undone by a future cleanup pass

- **Module resolution is by parent-directory walk-up, not redeclared dependencies.** Stories and
  `storybook/.storybook/preview.tsx` import framework runtime deps — `@radix-ui/react-direction`,
  `recharts`, `react-leaflet`/`leaflet`, `react-router` — that are deliberately **absent** from
  `storybook/package.json`. Node's own module resolution walks from `storybook/node_modules` up to
  the framework root's `node_modules` and finds the framework's real copies there, guaranteeing a
  single instance of each (verified: `pnpm ls -r react --depth 0` shows one version; the RTL toolbar
  correctly repositions a `Sheet`/`Select` popover, which only happens if `DirectionProvider`'s
  context identity is shared with the framework's own copies of Radix primitives; a `LeafletMap`
  story renders its markers, which only happens with one `leaflet` module holding one `L` singleton).
  Declaring these as explicit `storybook/package.json` dependencies at matching version ranges is
  fragile — any drift produces two copies of a package whose identity matters. The **one** exception
  is `react`/`react-dom`, pinned at the identical `^19.2.8` range: without it, pnpm's peer
  auto-install satisfies Storybook's own peer requirement with a second copy. This walk-up only
  works because `storybook/` is nested directly under the framework root — it must stay there, not
  become a sibling directory.
- **`storybook/tsconfig.json` needs a `"@/*"` path mapping to `../src/*`, but not for its own
  code.** Because the framework is consumed from source (no build step), a story's
  `@vitip/web-framework/ui` import resolves to the real `.tsx` file and pulls its whole reachable
  module graph into this project's type-check — including framework-internal files that use `@/`,
  which this program otherwise has no way to resolve. one-web's own `tsconfig.app.json` carries the
  identical fix for the identical reason (`"@/*": ["./framework/src/*"]`). `storybook/eslint.config.js`
  separately bans `@/` in this sub-package's _own_ files — the path mapping only exists so `tsc` can
  check the framework's own source, never so a story can use the alias itself.
- **`../src/vite-env.d.ts` is included directly in `storybook/tsconfig.json`, not duplicated** — its
  `/// <reference types="vite/client" />` and `__APP_VERSION__` ambient declarations must be part of
  the same TypeScript program for `env.ts`'s `import.meta.env` (and any future story pulling in a
  component that reads `__APP_VERSION__`) to type-check.
- **A bare dot-directory in a tsconfig `include` array resolves to zero files** — confirmed via
  `ts.parseJsonConfigFileContent`. `"include": [".storybook", ...]` silently type-checked nothing
  under `.storybook/`; it must be spelled `.storybook/**/*`.
- **`docs.autodocs` no longer exists on `main.ts`'s config type in Storybook 10** (`DocsOptions` was
  reduced to `defaultName`/`docsMode`) — the replacement is a project-wide `tags: ['autodocs']` on
  `preview.tsx`'s default export, which every story inherits without repeating the tag 63 times.
- **The root `vite.config.ts` is not auto-discovered** by `@storybook/builder-vite` — the builder's
  project root is `storybook/`, so `main.ts` points at it explicitly via
  `core.builder.options.viteConfigPath: '../vite.config.ts'`. That one setting also brings the `@`
  alias, `@tailwindcss/vite`, `@vitejs/plugin-react`, and the framework's own defines along with it.
- **`dev`'s file watcher must ignore `storybook-static/`** (`viteFinal`'s `server.watch.ignored`) —
  without it, running `storybook build` while `dev` is running crashes the dev server with `EBUSY`
  the moment the build writes to a file `dev` is watching.
- **`react-refresh/only-export-components` is off for the whole `storybook/` tree** (mirroring the
  framework's own `src/shared/ui/**` exception) — neither `.storybook/preview.tsx` nor any
  `stories/**/*.stories.tsx` goes through Vite's react-refresh plugin; Storybook has its own HMR.
- **`.storybook/manager.ts` (manager-UI theming, `storybook/theming/create` + `addons.setConfig`)
  must not import `@vitip/web-framework/config`, even just for `brand`.** The manager entry bundle
  builds as IIFE (confirmed by the dev server's own `"import.meta" is not available with the
"iife" output format and will be empty` warning), so `import.meta.env` is `undefined` there —
  and `shared/config/env.ts` reads `import.meta.env.VITE_API_BASE_URL` (and its other keys) at
  module scope, unconditionally, before any of its own per-key fallback logic runs. Importing the
  module at all, regardless of which export is actually used, throws `Cannot read properties of
undefined (reading 'VITE_API_BASE_URL')` and silently takes down the whole manager entry — the
  reskin doesn't half-apply, it doesn't apply at all, with no visible error unless the browser
  console is checked. `brand.wordmark` is a plain string-literal constant in `brand.ts` with no
  env dependency, so its value (`'ViTIP One'`) is copied into `manager.ts` directly instead of
  imported, same as the SVG logo mark below.
- **The brand logomark is a hand-copied base64 data URI, not an asset import.** `theme.brandImage`
  needs a plain URL string, and `src/shared/static/images/*.svg` has no `./exports` subpath for a
  config file outside `src/` to import through the public API the way a story does (only
  `./public/*` and `./styles/*` are exported). A data URI needs no bundler asset-resolution at
  all, which matters specifically here: the manager bundle is not guaranteed to go through the
  same `viteConfigPath`-pointed config `main.ts` gives the preview builder. Keep it in sync by
  hand if the logo mark ever changes.
- **`.lintstagedrc.mjs`, not a plain glob in `package.json`'s `lint-staged` field.** ESLint's flat
  config is not hierarchical — only one config file loads per invocation (the nearest one found
  walking up from cwd), so `storybook/eslint.config.js` never applies during a root-level
  `eslint .` run without an explicit `--config`, and a bare glob key can select `storybook/**` files
  but can't route them to a different linter. The root `*.{ts,tsx}` glob's own `matchBase` behavior
  (a slash-free pattern matches a file's basename at any depth) meant it would otherwise also catch
  `storybook/**` files and pass them to the _root_ linter, which explicitly ignores that directory —
  modern ESLint hard-errors ("File ignored because of a matching ignore pattern") on an explicitly
  passed path that matches a global `ignores`, not just warns. `.lintstagedrc.mjs`'s function-form
  task partitions staged files by path and invokes the correct linter for each side. Verified via
  `lint-staged --debug` against a real staged storybook file: routed to
  `eslint --fix --config storybook/eslint.config.js`, zero errors.
- **A story with a zero-parameter `render: () => ...` shows `{}` in the "Show code" panel, not
  real JSX, unless `parameters.docs.source.type` is set to `'dynamic'`.** Storybook's default
  (`SourceType.AUTO`) generates the visible source by printing the story's own `args` object
  whenever it decides a story "is not an args-based story" - which a custom `render` ignoring its
  own `args` parameter triggers, even though a real component renders underneath. `Default: Story
= {}` then has nothing to print but an empty object. `SourceType.DYNAMIC` instead captures the
  story's actual rendered React element tree and serializes _that_ back to JSX - confirmed to
  reconstruct a full, accurate tree (nested components, real prop values) for a story composed
  from inline JSX (e.g. `Dialog.stories.tsx`), and to at least show the wrapper component's own
  name (e.g. `<ControlledSwitch />`) rather than nothing for a story that delegates to a small
  local wrapper component holding its own `useState` (dynamic capture stops at a component
  boundary by design - it can't see inside another component's own render). Every story file
  using a zero-parameter `render` - 32 of the 57, both patterns above - sets this explicitly
  rather than relying on a project-wide default in `preview.tsx`, so simple args-only stories
  (`Button`, `Badge`, ...) keep `AUTO`'s cleaner, more minimal generated snippet instead of paying
  DYNAMIC's more verbose output for cases that don't need it.
- _*A production `storybook build` (what IIS or any static host actually serves) mangles every
  local identifier, including the story-local wrapper components most Controlled*/composite
  stories render through_* (e.g. `Table.stories.tsx`'s device-table wrapper, `Switch.stories.tsx`'s
  `ControlledSwitch`) - confirmed by reading a real built chunk: `render: () => jsx(Lo, {})`,
  `Function.prototype.name` of the wrapper reduced to a 1-2 letter mangled name by the minifier.
  The Docs page's "Show code" panel (`SourceType.DYNAMIC`, the bullet above) reads exactly that
  `.name` when a component has no `displayName`, so a deployed build rendered `<Lo />`/`<f />`
  instead of real JSX - a regression invisible in `storybook dev` (which never minifies) and only
  caught after deploying `storybook-static` to IIS. Storybook's own docgen babel plugin
  auto-assigns `displayName` for a story's `component:` (that survives fine - e.g. `Switch`'s own
  `l.displayName = 'Switch'` in the same built chunk) but never for a locally-defined render
  wrapper - hand-adding `.displayName` to every one of those (and every future one) doesn't scale,
  so `main.ts`'s `viteFinal` fixes it once at the minifier instead: Vite 8's Rolldown-based
  minifier can preserve `Function.prototype.name` via `mangle.keepNames`/`compress.keepNames`
  (Rolldown's own `MinifyOptions`, not reachable through Vite's plain `build.minify` boolean -
  set through `build.rolldownOptions.output.minify`; see `node_modules/rolldown`'s binding
  `.d.mts` for the exact shape). Scoped to this sub-package's own `viteFinal`, never the framework
  root's `vite.config.ts` - it has no bearing on the shipped application bundle applications
  actually deploy, and modestly grows this build's own chunk sizes (identifier names no longer
  shortened), an acceptable trade for an internal documentation tool.

## Manager UI theming

`main.ts`'s `title` field sets the browser tab title (rendered by Storybook as `${title} -
Storybook`, confirmed by reading `node_modules/storybook`'s own `renderHTML()`/`template.ejs` -
this isn't part of the typed `StorybookConfig` shape, same undocumented-in-types category as
`favicon`, so `main.ts` extends the type locally rather than casting the whole config object).
Deliberately distinct from `manager.ts`'s `brandTitle` below (the sidebar logo/wordmark) - the two
are unrelated Storybook config surfaces that happen to both say "ViTIP One". Without it, the
default falls back to this sub-package's own `package.json` `"name"` field
(`@vitip/web-framework-storybook`), which reads oddly as a browser tab title.

The Storybook manager chrome (sidebar, toolbar, logo) is reskinned to the framework's own dark-mode
brand palette (`.storybook/manager.ts`, `storybook/theming/create` + `addons.setConfig`) rather than
left as Storybook's default pink/purple. The palette itself lives in `.storybook/brandTheme.ts`
— colors ported by hand from `theme.css`'s `[data-theme='dark']` block (there is no CSS-variable
bridge into Storybook's theming API, so this is a values port, not a live link — if the brand
palette changes, `brandTheme.ts` needs a matching edit) — and is shared between `manager.ts` (the
chrome) and `preview.tsx`'s `parameters.docs.theme` (the Docs/autodocs content pane, a _separate_
theming surface `@storybook/addon-docs`'s `DocsContainer` reads on its own — confirmed against its
source; setting only the manager theme leaves the Docs pane on Storybook's own light "paper"
background). One shared object so the two surfaces can't drift apart from each other. The preview's
own theme toolbar also defaults to `dark`, matching CLAUDE.md's "dark is the default theme, no
OS-preference fallback" rule, rather than Storybook's own light default. `main.ts`'s `managerHead`
also overrides the browser-tab favicon with the framework's brand mark (the light-background `blue`
logo variant, the same one `index.html` already uses for the standalone host — not the `white`
variant `manager.ts` uses for the dark sidebar, which would be invisible on a light tab bar).

Two non-obvious mechanics behind the brand mark specifically, both worth knowing before touching
this again:

- **`brandImage` and a visible `brandTitle` are mutually exclusive in Storybook's own `<Brand>`
  component.** When `brandImage` is set, `brandTitle` is used only as the image's `alt` text and a
  link tooltip — never rendered as visible page content (confirmed by reading Storybook's own
  `Brand.tsx`). The only branch that renders `brandTitle` as visible content is `image === null`,
  where the title string is injected via `dangerouslySetInnerHTML`. Showing both a logo mark and
  "ViTIP One" as text therefore means _not_ using `brandImage` at all — `manager.ts` sets
  `brandImage: null` (via `create()`'s untyped `rest` parameter, since `ThemeVarsColors` types
  `brandImage` as `string | undefined` only, not `null`) and builds a small HTML string
  (`BRAND_HTML`) containing both a sized `<img>` and a text `<span>`, passed as `brandTitle`.
- **`brandImage`'s own `<Img>` component caps size at `maxWidth: 150px` / `maxHeight: 100px`** —
  the SVG asset has no `width`/`height` attributes on its root element, so a first attempt at this
  (using `brandImage` directly) rendered a ~100px logo, dominating the sidebar header. The
  `BRAND_HTML` approach above sidesteps this entirely: the `<img>` inside the HTML string carries
  its own explicit `width="20" height="20"`, under full control instead of fighting the cap.

Storybook's own built-in "Get started" onboarding checklist (a first-run sidebar widget tracking a
few basic tasks - opening What's New, changing a story via Controls, publishing to Chromatic) is
permanently hidden via a `<style>` block injected through `main.ts`'s `managerHead`, targeting
`#storybook-checklist-widget` - confirmed live in the DOM to be a plain, non-hashed id, unlike the
emotion-generated `css-*` classnames around it (which are not stable across builds and would be the
wrong thing to select on). There is no documented `main.ts`/`manager-api` config flag for this
checklist specifically - unlike `disableWhatsNewNotifications`, which covers a different, separate
auto-popup and was already set. The checklist itself never made an automatic network call on its
own (confirmed by reading its source - it only tracks local UI state such as story-args changes and
which page is open), so this isn't a dark-site-compliance fix, just an intentional simplification of
what a first-time visitor to this internal tool sees.

## `pages/ui-components` is retained

It stays as the in-shell demo — the target of `e2e/host.spec.ts` and `e2e/accessibility.spec.ts`,
the second entry in `dev/session.ts`'s hardcoded menu, and the reason CI asserts
`pnpm run build:host` keeps working. Storybook and the page answer different questions: the page
shows components inside the real shell with real theme/RTL/router; Storybook shows one component in
isolation across its prop space, with a generated prop table. Overlap between the two is accepted
for now.

## Consequences

- Good: a story lands in the same commit as the prop it documents — there is no second repository
  or pinned version for documentation to drift behind.
- Good: `pnpm verify` at the framework root is provably unaffected in behavior (confirmed by running
  it, full suite, before and after) except one CLI flag on the `knip` script.
- Good: an application's `node_modules` and CI install time are provably unaffected (confirmed
  against one-web's own `pnpm install --frozen-lockfile`).
- Good: stories importing only through the package's `exports` map function as a standing
  completeness check on the public API.
- Bad: Storybook is a **standalone-clone-only** workflow — it cannot run inside the nested
  `framework/` checkout the way `pnpm typecheck`/`pnpm test` can, the same limitation
  `pnpm-exec-nested-checkout-trap.md` already describes for `pnpm install`/`pnpm exec`.
- Bad: because its dependencies are not installed in the nested layout, one-web's pipeline — the
  framework's only _live_ gate today — cannot run Storybook's own verify. A job is added to this
  repo's own (currently dormant) `azure-pipelines.yml` so it is live the day that pipeline is
  registered; until then it is enforced locally from the standalone clone only.
- Bad: overlap with `pages/ui-components` is unresolved scope, not a design flaw — revisit once
  real Storybook usage exists.
