# CLAUDE.md — `@vitip/web-framework`

This repository is the reusable web framework every ViTIP web application is built on — the
modern equivalent of `RRM.Web`'s `VtWebGuiFramework` submodule. Applications (e.g. `One/one-web`)
consume it **from source** as a pnpm workspace package pinned to an exact version
(`"@vitip/web-framework": "workspace:x.y.z"`), attached at `framework/` as a **git submodule**.
The split's history, decisions and the framework/application boundary are recorded in one-web's
`docs/FRAMEWORK_SPLIT_PLAN.md`.

## Framework-specific rules

- **You are the framework, not an application.** Nothing here may import application code — no
  `@app/*`, no app locale files, no app pages. The only knowledge of "the application" is the
  host contract in `README.md` (`__APP_VERSION__` define, `initI18n({ loaders })`,
  `createFrameworkStore`/`createFrameworkRouter`/`AppProviders` composition).
- **No API, no identity provider, ever, on its own.** The framework never connects to an API or
  an IdP by itself — only implementing applications do (`useAuthBootstrap` + `GET /me`). The
  standalone host (`index.html` + `dev/`, `pnpm dev` → port 5174) runs the real shell around
  `pages/welcome` (Home) and `pages/ui-components` with a **hardcoded** menu (`dev/session.ts`)
  and a static session (`AppProviders`' `staticSession` prop / `useStaticSession`), with
  `VITE_AUTH_MODE=mock` baked into `vite.config.ts`. The UI Components showcase is not mounted by
  any application.
- **Alias**: `@/` → `src/`, for every cross-slice import (`@/shared/lib`, `@/entities/menu`, ...).
  Applications reach this package only through the `exports` subpaths in `package.json` — a new
  slice must be covered by an existing subpath pattern (`./entities/*`, `./features/*`,
  `./widgets/*`, `./pages/*`) or get a new one; never expect an app to deep-import a file.
- **i18n**: this package owns the `common` namespace (`src/shared/i18n/locales/*/common.json`).
  `nav.*` menu labels are application-owned; framework tests that need them use the fixture
  namespace in `src/test/locales/en/app.json`, registered by `src/test/setup.i18n.ts`.
- **Type roles and surfaces are yours to define.** `Typography`'s variants (`headline`, `title`,
  `label`, `body`, `small`, `hint`, `caption`) and the components' shapes (`Card`, `Badge`,
  `IconButton`, …) are the vocabulary applications must use - their ESLint config
  (`applicationStyleDiscipline`) bans raw `text-*` sizes and `rounded-*` radii in app code. Change
  the mapping here (or the tokens in `theme.css`); never expect an app to restyle itself.
- **e2e** (`e2e/`, `pnpm --filter @vitip/web-framework run e2e` from an application, or `pnpm e2e`
  standalone): Playwright against the standalone host - shell/chrome behaviour, host invariants
  (no external requests, static session), axe scans of the framework's pages. Chrome behaviour is
  tested HERE, never in an application's suite. The webServer command deliberately runs Vite via
  `node node_modules/vite/bin/vite.js`, not `pnpm exec` (see the nested-checkout rule below).
- **Component documentation lives in `storybook/`** - an isolated pnpm workspace project (listed
  in `pnpm-workspace.yaml`, _not_ in any consuming application's own workspace file), so its
  Storybook toolchain never installs into an application's `node_modules`. Run it from the
  **standalone clone only** (`pnpm --filter @vitip/web-framework-storybook run dev|build|verify`)
  - it cannot run inside the nested `framework/` checkout, the same constraint the nested-checkout
    rule below states for `pnpm install`/`pnpm exec`. Stories are **not** colocated next to their
    components: they live under `storybook/stories/` and import only through this package's public
    `exports` map (`@vitip/web-framework/ui`, `/config`, ...), never `@/` - the nested checkout has
    no Storybook deps installed, so a colocated `*.stories.tsx` would fail `pnpm typecheck`/`pnpm
lint` there. A `check-story-coverage.ts` gate (mirroring `scripts/enforce-page-tests.ts`) fails
    `storybook`'s own verify if a `shared/ui` module has no story. `pages/ui-components` is retained
    as the in-shell demo (real theme/RTL/router, exercised by `e2e/host.spec.ts` and
    `e2e/accessibility.spec.ts`) - Storybook documents one component in isolation across its prop
    space instead. Full decision, rejected alternatives, and mechanics (module resolution by
    parent-directory walk-up rather than redeclared deps, `viteConfigPath`, tag-based autodocs, why
    `knip`'s own script needed `--workspace .`):
    `docs/decisions/storybook-in-repo-isolated-subpackage.md`.
- **`@vitip/web-framework/vite`** (`vite-plugin.ts`): `frameworkPublicFiles()` serves and emits
  `public/theme-init.js` + `public/silent-callback.{html,js}` into an application's origin root -
  applications register the plugin instead of copying the files. Keep those three files here.
- **Tests**: `src/test/setup.ts` (jsdom shims + MSW) is exported to applications as
  `test-utils/setup`; keep it free of anything package-specific. Gate: `pnpm verify` (typecheck,
  lint, Steiger, page-test enforcement, theme-token + i18n-parity checks, coverage with the floors
  in `vitest.config.ts`); `pnpm build:host` must keep building.
- **Versioning**: `package.json` version + a row at the top of `README.md`'s History table in the
  same commit (gated in CI by `scripts/check-version-bump.ts`), then a follow-up commit in the
  consuming app for its pin/submodule pointer — full numbered steps, and what fails if one is
  skipped, in `docs/operations/release-checklist.md`.
- **When this repo is checked out as a submodule inside an application**: never run `pnpm install`
  or `pnpm exec` inside it (the application's root install owns `node_modules`; either one clobbers
  the layout — confirmed: a `pnpm exec lint-staged` husky hook once re-installed 758 packages into a
  nested `node_modules`). Build approvals and the supply-chain cooldown live in this repo's own
  `pnpm-workspace.yaml`, whose mere presence makes any pnpm process started inside this directory
  treat it as its own workspace root — full why, and the `.npmrc`/husky mechanics that work around
  it, in `docs/decisions/pnpm-exec-nested-checkout-trap.md`. Spell any command that would otherwise
  spawn `pnpm exec` (a script, a Playwright `webServer` command) as `node <package entry>` or
  `node_modules/.bin/<tool>` instead; `pnpm --filter @vitip/web-framework run <script>` from the
  application root is the supported nested equivalent.
- **SonarQube**: separate project `vitip-web-framework` (`sonar-project.properties`); the per-file
  `typescript:S3735` suppressions live there — keep them in sync when a file using the
  `void promise` idiom is added, renamed or deleted. Reliability must stay A.
- Commit messages: plain imperative summary, ≤100 chars, no trailers of any kind (commitlint +
  husky enforce the shape; see `commitlint.config.js`).

---

# Shared engineering conventions

This section is the **canonical, standalone copy** of the engineering conventions this package
shares with applications built on it (V1.5.1 — no longer mirrored verbatim from one-web's
`CLAUDE.md`; that file was trimmed down to only application-specific content and now points back
here instead). When a convention below changes, change it here; an application's own `CLAUDE.md`
should only describe how _its own_ code consumes the resulting contract, not re-document the
mechanism. Paths like `src/shared/...` mean this repository. A few passages below describe files
that live in a consuming application (e.g. `src/app/router/appRoutes.ts`, `pages/dashboard`) —
kept here as context because the rule around them originates in framework code, but the files
themselves are not in this repo; see the application's own `CLAUDE.md` for its side of the
contract.

## Stack

React 19 + TypeScript + Vite + Tailwind CSS v4 + Redux Toolkit/RTK Query + react-i18next, organized as
**Feature-Sliced Design (FSD)**. Package manager is **pnpm**, not npm (`corepack` fails in this environment
because it fetches the pnpm binary directly from `registry.npmjs.org`, bypassing the corporate Artifactory
`.npmrc`; pnpm was installed via `npm install -g pnpm` instead).

A consuming application's `docs/PROJECT_PLAN.md` carries the fuller architecture rationale and a
log of real bugs found/fixed pre-split — that document lives in the application repo (e.g.
one-web), not here; this file is this package's own quick-reference for the "how". `docs/decisions/`
(V1.16.8) carries the "why" for individual decisions this file only states the rule for — check
there before reopening a question a rule here answers with no visible reasoning attached.

## Deployment environment — hard rule

This platform runs on air-gapped **dark sites with no internet access**, and for most clients
**no GPU hardware** (procurement is difficult for these clients and this is expected to remain
true for years, not a temporary gap — confirmed 2026-07-08). Every future dependency choice must
be checked against both constraints, not just the map/real-time one documented below:

- **No internet**: no CDN-hosted scripts/fonts/tiles, no runtime calls to external services
  (mapping, geocoding, analytics, telemetry). Everything ships self-hosted/bundled and works
  against a fully offline backend.
- **No GPU (usually)**: avoid WebGL-dependent rendering on any mission-critical path (e.g. a live
  command-center map). A WebGL-based library is acceptable only as an optional, feature-detected,
  config-gated capability for the subset of sites that do have GPU-capable hardware — and it must
  be lazy-loaded so GPU-less sites never pay its bundle cost.

## Commands

```bash
pnpm --filter @vitip/web-framework dev            # standalone host, http://localhost:5174
pnpm --filter @vitip/web-framework build:host     # static build into framework/dist-host
pnpm --filter @vitip/web-framework preview
pnpm typecheck                # tsc -b --noEmit only
pnpm lint                     # eslint
pnpm lint:fsd                 # Steiger — FSD layer-boundary checks
pnpm test                     # vitest run (all tests)
pnpm test -- <path>           # run a single test file
pnpm test:watch                # vitest watch mode
pnpm test:coverage             # vitest with coverage
pnpm test:enforce-pages        # fails if any src/pages/* lacks a test file
pnpm check-theme-tokens        # fails if theme.css defines a named --spacing-* key
pnpm check-i18n-parity         # fails if this package's locale JSON files have mismatched keys
pnpm verify                    # full gate: typecheck + lint + lint:fsd + test:enforce-pages +
                                #   check-theme-tokens + check-i18n-parity + coverage
pnpm --filter @vitip/web-framework run e2e   # Playwright against the standalone host (shell/chrome + axe)
```

When run nested inside an application checkout (as `framework/`), the equivalents are
`pnpm --filter @vitip/web-framework run <script>` from the application root — see the "When this
repo is checked out as a submodule" rule above; never `cd framework && pnpm <script>`.

## Local iteration workflow — hard rule

`pnpm verify` mirrors the full CI gate (typecheck + lint + lint:fsd + test:enforce-pages +
check-theme-tokens + check-i18n-parity + coverage) and is too heavy to run after every small local
edit — this package's own Azure pipeline already runs it on every push, so re-running the whole
thing locally after each micro-change is redundant work, not extra safety.

- **During iteration** (after each small change): run only the targeted check — `pnpm typecheck`,
  `pnpm lint` (scoped to the touched files where practical), and `pnpm test -- <path>` for the
  relevant test file(s).
- **Before considering a task done** (handing back to the user, or before committing): run the
  full `pnpm verify` once, so nothing slips through.

## Versioning — hard rule

`package.json`'s `"version"` field is the single source of truth for this package's version,
starting from **1.0.0**. **Every change bumps this version** — patch (`1.0.x`) for fixes/small
changes, minor (`1.x.0`) for new components/features, major (`x.0.0`) for breaking API changes
(an FSD layer restructure, a breaking exports-map change). This applies to Claude Code sessions
too: after making a code change, bump `package.json`'s version and add a new row to the **top** of
this `README.md`'s "History & Release Notes" table in the same commit/turn — don't batch version
bumps across unrelated changes. The full ritual, including the consuming application's follow-up
commit (its `workspace:x.y.z` pin, its submodule pointer, its own version bump) and what fails if a
step is skipped: `docs/operations/release-checklist.md`. This package has no Docker image of its
own; the consuming application's Docker tag tracks only the application's own version.

## Writing Sonar-clean code — hard rule

Local SonarQube (`vitip-web-framework` — this package's own project, separate from an application's;
see the "SonarQube" bullet under Framework-specific rules above) checks a few things nothing else
in this toolchain checks: cross-file
new-code duplication, several SonarJS code smells ESLint's own rule set doesn't cover, and
new-code coverage (a diff-based metric, genuinely different from the whole-repo absolute floors
in `vite.config.ts`'s `coverage.thresholds` above — a small, under-tested new page barely moves
a ~92% global number but can easily fail Sonar's new-code gate on its own). Because `pnpm verify`
has no Sonar step, treat a scan as a cheap **final confirmation that a change written correctly
should just pass** — not a safety net to lean on. Write to these rules from the start:

- Every component destructuring props directly in its function signature types them as
  `Readonly<XProps>` (rule `S6759`).
- Prefer a semantic `<output>` element over a `<div role="status">` for a live-region-style
  status indicator — `<output>` carries the implicit ARIA `status` role natively (`S6819`).
- Never nest template literals — build a conditional string segment in its own local variable
  first, then interpolate that variable into the outer one (`S4624`).
- Keep function/hook parameter counts to 7 or fewer; prefer a single options object or request
  record beyond that (`S107`).
- Extract a string literal repeated 3+ times to a shared constant instead of retyping it
  (`S1192`).
- Keep functions simple enough to stay under Sonar's Cognitive Complexity threshold (~15) —
  extract a named helper/hook for compound conditional logic instead of inlining it.
- This list is the _proven-recurring_ subset seen so far, not the full "Sonar way" ruleset — if a
  scan ever surfaces a new, previously-unseen rule, add it here once understood so this stays a
  living record instead of one-off tribal knowledge re-learned every time.

**Duplication specifically needs a different habit, not a rule to memorize**: before adding a new
page/component/hook that resembles an existing one, search the codebase for the existing pattern
first and reuse it or extract the shared piece immediately — don't copy-paste now and extract
later in a follow-up fixup commit. This is the same discipline the "Component reuse" hard rule
below already asks for; duplication is one of the most common ways a Sonar gate fails in practice,
usually between two call sites that both needed the same filter-state shape, the same create/edit
form scaffold, or the same review-dialog verdict+reason form — extract the shared piece into
`entities`/`shared/lib` (or `widgets` if a feature can't import a sibling feature under FSD's
layer-direction rule) at first duplicated use rather than waiting for a third copy.

**SonarQube Reliability rating must always stay A** — explicit user requirement (2026-08-20). The
Reliability rating is driven purely by open `BUG`-type issues on `main` (`/api/issues/search?
componentKeys=vitip-web-framework&types=BUG&resolved=false`, not the `/api/measures/component` endpoint —
the `claude-mrha` analysis token gets `403 Insufficient privileges` there, see the sonarqube-access
memory), rated by the single worst open bug's severity: A = none, B = worst is Minor, C = worst is
Major, D = worst is Critical, E = worst is Blocker. Any code change that introduces a new BUG-type
issue (not just a Code Smell/Vulnerability) must fix it — or, if it's a genuine tool false positive
(see the `css:S4662` precedent below), suppress it via `sonar-project.properties`'
`sonar.issue.ignore.multicriteria` with a comment explaining why, following the existing pattern
there — before considering the change done. Two real cases fixed 2026-08-20, kept as precedent:

- `typescript:S2137` ("do not use 'Map' to declare a function") on `shared/ui/Map.tsx`'s exported
  `Map` component — a real footgun (shadows the built-in `Map` constructor for every file importing
  it), fixed by renaming the component (and its props type) to `LeafletMap`, not suppressed.
- `css:S4662` ("unexpected unknown at-rule") x2 on `theme.css`'s `@custom-variant`/`@theme` — a
  genuine tool gap (Sonar's bundled CSS parser predates Tailwind v4's CSS-first at-rules) with no
  code fix possible without breaking Tailwind v4 itself, so suppressed via
  `sonar.issue.ignore.multicriteria` (`e10`) instead, same as the existing `S3735`/`S1874`/`S6478`
  false-positive suppressions above.

## Architecture — Feature-Sliced Design

Layers, strictly one-way imports: `app → pages → widgets → features → entities → shared` (a layer may only
import from layers below it). Enforced by `pnpm lint:fsd` (Steiger, config in `steiger.config.ts`), not
generic ESLint import rules. Three deliberate, already-configured exceptions exist there (shared segments
skip per-slice public-api requirements; `pages/*` are intentionally flat with no `ui/` segment;
single-consumer features are allowed) — don't re-litigate these, read the comments in `steiger.config.ts`
if unsure. (A fourth — `shared/lib/hooks/redux.ts` type-only-importing `RootState`/`AppDispatch` from
`app/model` for typed `useAppSelector`/`useAppDispatch` hooks — was removed in V2.7.3, framework-split
P0.2: the hooks had no consumers, every feature already types its own `useSelector`, and the framework
can't know the application's `RootState`. The store is now built by `createFrameworkStore()` in
`src/app/model/createFrameworkStore.ts` — the framework's reducers/middleware plus whatever the
application passes in — and `AppProviders` takes that store as a prop instead of importing it; the
test-utils `createTestStore` calls the same factory, so the two can no longer drift.)

`app`'s own segments are named for purpose, not content, per `@feature-sliced/steiger-plugin`'s
`fsd/segments-by-purpose` rule (added in the plugin's 0.7.0, applied V2.5.3): `layout` (shell components),
`router`, `styles`, `model` (the Redux store + RTK error-logging middleware — formerly `store`), and
`composition` (the app-wide provider tree + top-level `ErrorBoundary` — formerly `providers`; not named
`ui`, since Steiger's `fsd/no-ui-in-app` rule forbids an app-layer `ui` segment specifically). Likewise
`shared/static` (fonts + the vitronic logo SVGs — formerly `shared/assets`).

Every `shared` segment (`api`, `config`, `lib`, `i18n`, `ui`) has an `index.ts` barrel — always import from
the barrel (`@/shared/lib`), never reach into an internal file (`@/shared/lib/utils/cn`), or Steiger's
`no-public-api-sidestep` rule fails.

## Component reuse — hard rule

Before writing a new component, check whether `shared/ui`, `widgets`, or `entities` already has one that
does the same job (or close to it) — search by what it does, not just by name, since a duplicate rarely
shares a name with the original. Extract a piece into `shared/ui`/`widgets`/`entities` **at first use**
when it could plausibly serve another page, rather than waiting for a second call site to justify the
move. This is currently enforced by code review, not lint — there is no automated check that can detect
semantic duplication (unlike FSD layer direction, which `pnpm lint:fsd` enforces structurally), so
double-check by eye (or when reviewing a PR) rather than relying on `pnpm lint`/`pnpm lint:fsd` to catch a
newly-written component that duplicates an existing one.

`shared/ui`'s `DataTable` (`Table.tsx`) is the one table — an infinite-scroll capability lands as a
mode on it later, never as a port of VITRONIC's legacy `VtWebGuiFramework` `<DataTable>` (a
~4,830-line hand-rolled sliding-window layout engine with no ARIA roles and an unproven
incremental-loading path): `docs/decisions/datatable-infinite-scroll-over-legacy-port.md`.

## Prop documentation — convention (V1.16.6)

Ported from an audit of VITRONIC's legacy VtWebGuiFramework: every exported prop on a
`shared/ui` component carries a JSDoc comment explaining what it does, not just its type — the
prop type _is_ the framework's documentation for its consumers (the UI Components showcase only
demonstrates what someone thought to add a demo for, so the type is often the only place a
restriction is actually written down). Where a restriction on a prop's use would cost more to
express in the type than it's worth (a discriminated union that fractures an otherwise-simple prop
type, for instance), write the restriction in the JSDoc instead of contorting the type to enforce
it — a documented convention a consumer can misuse is preferable to a type so complex nobody can
read it. Applied incrementally, going forward, to new and touched components — not a retrofit pass
over `shared/ui`'s existing exports.

## Runtime configuration — hard rule (V1.16.4)

`shared/config/env.ts` (`window.__ENV__` → `import.meta.env.VITE_*` → a per-key default) is the
**only** config reader in the framework, and per-key defaults already make every value tolerant of
absence — but the doctrine behind that shape was never written down until now, ported from an audit
of VITRONIC's legacy VtWebGuiFramework:

- **A config value is an initial value, never live state.** `env.ts` is read once, at module load;
  anything a slice/feature exposes afterwards (theme, focus mode, nav style) can move independently
  of what `env.ts` said at boot. To learn what's currently in effect, read the slice/hook that owns
  it — `useTheme()`, `useFocusMode()`, `useMenuStyle()` — never `env.ts` again after boot.
- **Three tiers of failure, from least to most severe**: (1) silent default — an absent or
  unrecognized value quietly falls back, no error surfaced (e.g. `MAP_BASE_LAYER`'s "an unrecognized
  value degrades to `osm`, never escalates to a GPU/internet-dependent path" rule, already in force);
  (2) logged and dropped — reserved for a value that's present but structurally invalid, once such a
  case exists; (3) throw, the app does not start — reserved for the one requirement that's genuinely
  load-bearing (none of `env.ts`'s current keys rise to this; every one of them has a working
  default). A new config key should be designed to land as low on this ladder as it can.
- **No runtime schema validation** — deliberate, to keep validation off the startup path. Type safety
  comes from `env.ts`'s own TypeScript types at the call site, not a schema checked against the live
  environment on every boot.

## Routing — page routes, 404, and route errors

Page routes are declared **only** via `pageRoute()` (`src/app/router/pageRoute.ts`, which also owns the
`RouteHandle` type) — it bundles react-router's route-level `lazy` (which is what makes
`useNavigation()`/`PageProgressBar` genuinely track a route-chunk fetch; a plain `React.lazy()`+`<Suspense>`
inside `element` is invisible to the router and left the progress bar permanently dead — a real bug, fixed
V1.18.3), `HydrateFallback` (skeleton on a hard/first load of the URL), and `handle.Skeleton` (skeleton
during client-side navigation, resolved generically by `AppLayout` via `matchRoutes` — V1.18.4/5) from one
declaration so they can't drift. The route tree is assembled by **`createFrameworkRouter({
authenticatedRoutes })`** (`src/app/router/createFrameworkRouter.tsx`, V2.7.4 — framework-split P0.3): the
framework owns every route that isn't an application page (login, the OIDC callback, the protected
`AppLayout` shell, the catch-all), and the application contributes only the pages inside the shell —
`src/app/router/appRoutes.ts`'s `authenticatedRoutes` array, the one file `pnpm gen:page` edits. The
factory also provides that array to the shell through `AuthenticatedRoutesContext`
(`src/app/router/routesContext.ts`, mounted above `RootLayout` so `CatchAllRoute`'s own `AppLayout` sees
it too); `AppLayout` reads it with `useContext` for skeleton matching instead of importing the route
table, which is what lets the shell live in the framework while the table stays with the app (and is also
what previously forced `appRoutes.ts` to be a separate module from `router/index.tsx` — importing it from
the file that renders `<AppLayout />` would have been circular). Route paths needed by more than one file
(`/login`, `/`) live in `ROUTES` (`shared/config`) — never re-hardcode them.

**Breadcrumbs** are framework-owned and menu-driven: `widgets/Breadcrumbs` builds the trail from the
login API's menu tree (`useMenu()` — exact node match, then nearest ancestor by path prefix), then
appends the deepest match's `handle.parentCrumb` and `handle.crumb`, with a Home link always first.
The only per-page surface is the optional `pageRoute()` metadata (`menuRoute`, `crumb`, `parentCrumb`
— see `MenuRouteHandle` in `entities/menu`), for a route with no menu node of its own; `crumb`/
`parentCrumb` are params-only (no data fetching) by design. `AppLayout` mounts the trail in a
translucent always-navy overlay strip directly under the header (`--breadcrumb-strip-*` tokens);
on a non-full-bleed page `<main>` gets matching top padding so the strip never covers content.

**The top-nav shell, chromeless routes & the floating nav menu (V1.18.0)**: the desktop navigation
is `widgets/TopNavMenu`, a horizontal nav in the header — depth-0 menu areas split around a centre
vitronic logo button (a `1fr/auto/1fr` grid in both the header and the nav keeps that logo on the
exact viewport centre), the active area marked by an underline in `--top-nav-active-indicator` (prefix-matched
via `isRouteActive`), a group area's children in a hover/focus/click-revealed submenu panel overlaying
the page flush under the header, and depth ≥ 2 nodes as a `DropdownMenu` off their submenu item.
`AppHeader` receives it through a `nav` slot prop from `AppLayout` (a widget can't cross-import a
sibling widget). **Domains:** when `GET /me`'s menu is domain-shaped — every depth-0 node a
route-less group with children (`isDomainMenu`, `features/visible-menu`) — the depth-0 nodes are
domains: a click on the centre logo opens `DomainPicker` (a full-screen radial chooser), and the
header, drawer and breadcrumbs show the selected domain's pages (`useSelectedDomain`; the pick
persists). Any other menu shape keeps depth-0 as the pages, unchanged. **Moving the nav:** the
logo is the drag handle — past a 6px threshold a press lifts the nav out of the header; floating,
the logo stays where it was dropped and the page names (with icons) extend from it towards the
screen's middle, as a row or a column (a layout button on the bar's outer edge switches), and a
toggle beside the logo collapses them to just the logo; dragging it back over the header docks it (`features/nav-dock`, persisted, replacing
V1.18.0's logo hide/show toggle). The header wordmark shows the selected domain's name, and the
breadcrumb strip is no longer mounted under the header. Below `md` the nav is hidden and `SideMenu` —
now the mobile `Sheet` drawer only — is the navigation. A route declared with `pageRoute({
chromeless: true })` (currently only the home dashboard at `/`) renders its content **full-bleed
under the chrome, which stays** — it only drops `<main>`'s padding; only focus mode still collapses
the header/footer (`AppLayout`/`RootLayout` keep them mounted at zero height, and the header wrapper
is `overflow-hidden` only while collapsed, or it would clip the submenu overlay). Full decision,
rejected alternatives and the browser-only pitfalls hit on the way:
`docs/decisions/top-nav-shell-over-sidebar.md`. Navigation whenever the top nav isn't usable (focus
mode) is `widgets/FloatingNavMenu`, the arc-shaped floating menu ported from
`Vitip.One.UI`'s `floating-nav-menu.tsx`. Three non-negotiables baked into that port: it renders
purely from the login API's menu + permissions (Dynamic menu security rule below - never feed it a
static nav config), its colors come only from the always-dark `--floating-nav-*` tokens in
`theme.css` (like `--header-*`, deliberately not theme-flipped), and every transform is
direction-aware (mirrored skew/slide/arc + `-rtl` keyframe variants in `theme.css` - see the
Responsive design rule on transforms not auto-flipping with `dir`). Its Compact/Expanded preference
lives in `features/nav-menu-style` (localStorage, same eslint exception pattern as theme-toggle).

`src/app/router/index.tsx` has a trailing `path: '*'` route rendering `CatchAllRoute` for any unmatched
URL — while the boot-time session check is in flight it shows a skeleton (a hard refresh of a menu-driven
page hits this every time); once resolved, a logged-out visitor is redirected to `/login` with
`state.from` (V1.26.0 — deliberately uniform for every unmatched path, placeholder or bogus, so nothing
about which pages exist leaks; there is no standalone 404 page anymore), and an authenticated one gets
`AppLayout` + `pages/placeholder`, which resolves the title from the login API's menu and falls back to
not-found messaging for paths not in the menu either. Every top-level route also sets `errorElement:
<RouteErrorBoundary />` (`src/app/router/RouteErrorBoundary.tsx`): react-router's own error boundary for
errors thrown during a route's render, which a plain React `ErrorBoundary` above the router can't catch on
its own once react-router owns the tree below it. `AppProviders`' `ErrorBoundary` remains the outermost
fallback for errors outside the router entirely. Both report through `reportError` (see Error reporting
below). `ProtectedRoute` passes the blocked location as `state.from`, and `LoginRedirect` carries it through the
OIDC round-trip back to `AuthCallbackRoute` — deep links survive the login; don't replace either side
with a hardcoded `'/'`.

## Forms & validation

**No reference implementation currently exists.** `features/auth`'s email/password `LoginForm` — the
previous reference for the pattern below — was removed when login moved to a Keycloak OIDC
Authorization Code + PKCE redirect (there is no local credential form to validate any more; see the
Auth section). `zod` and `shared/lib`'s `zodErrorsToFieldErrors` helper were removed with it (no
remaining consumer, and an unused dependency fails `pnpm knip`) rather than kept as speculative
framework surface — reintroduce both when the next real form actually needs them, following the
pattern documented here rather than hand-rolling validation per page.

Previous pattern, to restore verbatim on the next form: a **zod schema built as a factory over `t`**
(`createXSchema(t: TFunction)` — a plain function, not a component, so it can be called once per
submit) so validation messages come from i18n rather than being hardcoded at module load before the
locale resolves, validated on submit via `schema.safeParse(values)`, and mapped to per-field errors
with a `zodErrorsToFieldErrors` helper that reduces a `ZodError`'s `issues` to a flat `{ fieldName:
message }` record (first issue per field wins). Field errors drive `shared/ui`'s `Input`'s `invalid`
prop plus a `Typography variant="hint"` error line below it, the same as the existing top-level
mutation-error pattern. `<form>` gets `noValidate` so zod owns all validation messaging instead of
the browser's untranslated native tooltips. (A form library like `react-hook-form` was considered but
intentionally not added when this pattern was first written — add one when a second/third form makes
the boilerplate savings worth the new dependency, not before.)

### Control status model — hard rule (V1.16.3)

Ported from an audit of VITRONIC's legacy VtWebGuiFramework, whose own controls had accidentally
implemented the wrong version of this once (hovering an invalid input erased its error line — the
states were ranked instead of adding up). Every `shared/ui` control with a notion of status follows
one contract, on two axes:

- **Status** — set by the _consumer_, exactly one at a time, defaulting to the idle/unset state:
  `disabled`, `invalid`/`error`, `edited` (a value changed since load — see `FormField`'s `edited`
  prop). Where two would apply at once (a changed value that's also invalid), the consumer's own
  logic decides which one holds — the status is a single source of truth living outside the
  control, never resolved by CSS ranking.
- **Interaction** — determined by the control itself (`:hover`, `:focus-visible`, `:active`), never
  settable by the consumer.

**States add up, they never rank.** A hovered-and-invalid control shows _both_ — the invalid colour
does not disappear under the pointer. Concretely: pair every `aria-[invalid=true]:...` utility with
its own `aria-[invalid=true]:hover:...`/`aria-[invalid=true]:focus-visible:...` variants (see
`Input`'s `inputVariants` for the pattern) rather than relying on a bare `hover:`/`focus-visible:`
rule to not clobber it by cascade order.

**`:focus-visible`, not `:focus`.** Browsers already give text-editing elements (`<input>`,
`<textarea>`) focus-visible-on-pointer-click natively — "whoever types has to see which field takes
the input" — so `focus-visible:` in `shared/ui` gets this carve-out for free; nothing extra to write.

**An invalid entry is `attention-high`, never `destructive`** — see the colour-vocabulary hard rule
under Theming below. `Input`, `Textarea` and `FormField`'s `error` hint all follow this.

### Placeholders — hard rule

**Every `shared/ui` `Input` and `Textarea` in the app must have a `placeholder`**, no exceptions — even
when a visible `<label>` already names the field (labels say what the field is, placeholders show the
expected format/example, e.g. `you@example.com`). Placeholder text is copy, so it follows the same i18n
hard rule above: `t('key', 'Default text')`, with the key added to both
`src/shared/i18n/locales/{en,ar}/common.json`. This is currently enforced by code review, not lint — there
is no ESLint rule that flags a missing `placeholder` prop on `Input`/`Textarea`, so double-check this by
eye (or when reviewing a PR) rather than relying on `pnpm lint` to catch it.

## i18n — hard rule

**Every `t()` call must include a default string**: `t('key', 'Default text')`. Suspense mode is disabled
project-wide in `src/shared/i18n/i18n.ts` specifically because of this convention — locale JSON is
lazy-loaded, and without a default, a component can render completely blank if it paints before the locale
chunk resolves (a real bug found via a flaky test). Add new keys to **both** `en` and `ar` under
`src/shared/i18n/locales/` — `pnpm check-i18n-parity` (`scripts/check-i18n-parity.ts`, part of
`pnpm verify`) fails the build if the two locales' key sets ever diverge, per namespace file.

**Two namespaces, one per owner (V2.7.2, framework-split P0.1 — see `docs/FRAMEWORK_SPLIT_PLAN.md`):**
`common.json` is the **framework's** namespace (auth, header, footer, placeholder, floating nav, the
ui-components showcase, generic `common.*` strings) and `app.json` is the **application's** (the
server-driven menu's `nav.*` labels, `dashboardHome.*`, `liveEvents.*`, and plop's `pages.*.title`).
Put a new key in the file of whoever owns the feature. Call sites don't change: `common` is the
`defaultNS` and every application namespace is a `fallbackNS`, so a bare `t('dashboardHome.title',
'Default')` in app code and a bare `t(node.labelKey)` on a runtime menu node in a framework widget both
resolve without a prefix. The instance is initialized by the **application**, not at module load:
`main.tsx` (and `src/test/setup.ts`, which awaits it) call `initI18n({ loaders: appNamespaceLoaders })`
from `@/shared/i18n` — `appNamespaceLoaders` (`src/shared/i18n/appNamespaces.ts`) holds the dynamic
`import()` of `app.json`, which has to be written next to the JSON because Vite resolves that glob
relative to the importing file, and is why the framework can't load an application's namespace on its
behalf. `initI18n` is idempotent (later calls return the first promise) and never rejects — init
failures go through `reportError` and the app keeps rendering `t()`'s default strings.

**Never take a user-visible label from the backend** (ported from the VtWebGuiFramework audit,
V1.16.4). The dynamic-menu contract already gets this right — `GET /me`'s menu nodes carry a
`labelKey` resolved through i18n, never a server-supplied string — because a translation shipped by
the backend is a second, parallel source for the same text, and one this framework cannot reach when
the language changes. Apply the same rule to any future endpoint that returns display text (a
column heading, a filter label, a status name): resolve it through `t()` from a `labelKey`/enum the
backend sends, not through a string the backend already localized.

Hardcoded JSX text is enforced, not just conventional: `eslint-plugin-i18next`'s `no-literal-string` rule is
wired into `eslint.config.js`, scoped to `src/pages`, `src/widgets`, `src/features`, `src/app` (not
`shared/ui`/`entities`, which legitimately contain non-copy literals like Tailwind classes and cva variants).
`pnpm lint` fails on any raw JSX text node in those layers. Known exceptions already configured: the fixed
"ViTIP One" brand wordmark (regex-excluded, or `eslint-disable-next-line i18next/no-literal-string` where
it's split across styled `<span>`s) and email-address-shaped strings (dev sample credentials). Class
components (no hooks) call `i18n.t('key', 'Default')` directly via the default-exported instance from
`@/shared/i18n` instead of `useTranslation()` — see `src/app/composition/ErrorBoundary.tsx`.

## Theming — hard rule

All design tokens live in `src/app/styles/theme.css` only. **Never add named spacing keys** (e.g.
`--spacing-sm`, `--spacing-md`) to the `@theme` block — Tailwind v4 resolves `max-w-*`/`w-*`/`h-*`
T-shirt-size utilities from that same `--spacing-*` namespace, so a custom key silently overrides Tailwind's
built-in scale. This broke the entire login page layout once (a real incident, not hypothetical) — use
Tailwind's default numeric scale (`gap-4`, `p-6`, ...) for spacing instead; `pnpm check-theme-tokens`
(`scripts/check-theme-tokens.ts`, part of `pnpm verify`) fails the build if one slips back in. Colors are semantic tokens
(`background`/`foreground`/`primary`/`card`/`accent`/...) reassignable from one file; dark mode toggles via
`document.documentElement.dataset.theme`, applied globally through an always-mounted `ThemeEffect` in
`src/app/composition/AppProviders.tsx` (a component-scoped `useTheme()` call is not enough — it must run on
every route, including `/login`).

**Colour vocabularies — hard rule (ported from VITRONIC's VtWebGuiFramework reference, V1.16.2)**: three
token groups carry meaning and **never substitute for each other**, regardless of which happen to share a
hex value.

- **Attention ladder** (`attention` / `attention-high`) — how much of the _user's_ attention a thing
  deserves, never a severity judgement in the abstract. Nothing needing attention gets no colour at all
  (the normal `foreground`/`muted-foreground` text). Something notable but uncritical gets `attention`. An
  invalid or missing form entry gets `attention-high` — **never `destructive`**: the control itself is in
  no fault state, the entry needs the user's attention.
- **Signal colours** (`success` / `warning` / `destructive`) — the state of **a thing the page shows** (a
  device's health, an event's severity), never the state of the interface showing it. A `destructive`
  badge says the _subject_ is faulted; it says nothing about whether the user did anything wrong.
- **Interaction colour** (`ring`/`accent`, brand-attention-based) — "this reacts to you": hover, focus,
  and marking something as interactive. Never repurposed to express a status.

A state is expressed **once** — by the surface or by the control on it, never both (a destructive-tinted
card with a destructive button on it is a contradiction, not emphasis). `attention-high` and `warning`
intentionally alias the same hex (status/warning: `#a65f00` light, `#e6932b` dark) — same precedent as the reference: one colour, two names, so
the _token chosen at the call site_ states which vocabulary is meant.

**Dark is the default theme** (V1.19.2): a fresh visit with no persisted `vitip-theme` localStorage value
starts dark — the OS `prefers-color-scheme` is deliberately ignored; only an explicit in-app toggle
(persisted by `useTheme()`) overrides it. This default lives in **two places that must stay in sync**:
`getInitialMode()` in `src/features/theme-toggle/model/themeSlice.ts` (the real state) and
`public/theme-init.js`, a blocking classic `<script src>` in `index.html`'s `<head>` that stamps
`data-theme` on `<html>` before first paint so the dark default doesn't flash the light theme while the
app bundle loads (ThemeEffect alone runs too late for that). It's an external file, not an inline script,
because the production CSP is `script-src 'self'` with no `'unsafe-inline'`/hash (V1.27.1 — a hash would
silently break on CRLF/LF checkout differences) — never add an inline `<script>` to `index.html`.

**Tailwind v4 split `translate`/`scale`/`rotate` out of `transform` into their own native CSS
properties** — this breaks 1:1 porting of hover/animation classes from the Tailwind v3 reference codebase
(`Vitip.One.UI`). A class list with only `transition-opacity` (or missing `transition-transform` on the
relevant variant) will report `getComputedStyle().transitionProperty` as just `"opacity"`, so a
`translate-x-*` change on that element applies **instantly with no animation** instead of transitioning —
in the worst case (an opacity-faded overlay that also translates) the element jumps fully off-screen the
instant the state changes and then fades in invisibly, i.e. it looks like the animation silently does
nothing. Confirmed twice: the sidebar accordion open/close (fixed via `theme.css`'s `sidebar-submenu-down/up`
`@keyframes` + `--animate-*` `@theme` tokens — Radix's `--radix-collapsible-content-height` animation
has the same class of gap) and the sidebar menu-item hover "shimmer" sweep
(`widgets/SideMenu/ui/MenuItem.tsx` — fixed by adding `group-hover:transition-transform` alongside
`transition-opacity duration-300`, matching `Vitip.One.UI/app/components/layout/sidebar.tsx`'s
`group-hover/button:transition-transform`). When porting any animation from that reference, verify with
`getComputedStyle(el).transitionProperty` while genuinely hovered (a real mouse hover, not a synthetic
`dispatchEvent('mouseover')` — that doesn't set the CSS `:hover` pseudo-class) that the property actually
changing is included in the list.

## Accessibility — hard rule

`eslint-plugin-jsx-a11y`'s `recommended` flat config is wired into `eslint.config.js` project-wide (unlike
the i18n literal-string rule, this applies to `shared/ui` too — accessibility is a base component-library
concern). `e2e/accessibility.spec.ts` runs `@axe-core/playwright` (WCAG 2 A/AA tags) against the login page
(light/dark/Arabic-RTL) and the dashboard, as part of the existing `e2e` CI job — no separate job needed,
Playwright auto-discovers every `*.spec.ts` under `e2e/`. It only fails on `critical`/`serious`-impact
violations (moderate/minor are logged, not gated, to avoid a noisy false start from Radix UI markup this
app doesn't fully control) — tighten this once that baseline is clean.

When testing a page state reached via a Radix popover/select/dropdown, wait for its portal to fully unmount
(e.g. `await expect(page.getByRole('listbox')).not.toBeAttached()`) before running axe — Radix applies
`aria-hidden` to background siblings while a popup's exit animation is still in flight (`data-state="closed"`
but not yet removed), which axe correctly flags if scanned mid-animation. That's a transient state, not a
real bug; this was confirmed by reproducing and fixing exactly this false-positive during initial rollout.

Colours come from the "Token Documentation" design spec, one palette per mode (`--ds-light-*` /
`--ds-dark-*` in `theme.css`). Where the spec's own light file contradicts itself (swatch vs written
hex) the readable value wins: light `text/muted`/`text/secondary` are `#374650` (8.1:1 on the
page), and light `action/primary` is the navy swatch `#001e46`, not the written `#2ff3e0` (~1.2:1
as text on near-white). Light surface/elevated and surface/selected are `#f4f6f7` (the designer's
2026-10-08 colour reference, replacing the spec's `#d4d9dd`), and light `--secondary` is white
surface/base outlined by `--secondary-border` (border/default) - in dark mode `--secondary-border`
is the fill itself. `--foreground-secondary` (`text-foreground-secondary`) is text/secondary, for
supporting icons. Popups (`DropdownMenuContent`, `PopoverContent`) sit on `bg-card`, like the
Select list. Change a colour in `theme.css` only - never override it from an application.
Known open contrast gap: the dark spec pairs off-white text with
status/critical `#e85263` (~3.3:1, under AA for small text) - the destructive button in dark mode.
The earlier composite-colour fixes (light `--primary` `#0075aa`, dark `--destructive` `#de0028`) were
superseded by the spec; background on them: `docs/decisions/wcag-composite-brand-colors.md`.

`Button` uses `transition-colors` (~150ms): scanning immediately after a theme toggle can catch
background-color/color still interpolating between the light and dark token values, which axe correctly
flags as insufficient contrast even though both steady-states pass — confirmed via `getComputedStyle`
immediately post-toggle showing an in-between color matching neither token. Same category as the Radix
popover exit-animation false positive above; the dark-mode login a11y test waits ~300ms after the toggle
before scanning, for the same reason the RTL test waits for the popover to unmount.

## Responsive design — hard rule

The app must work down to a small mobile viewport (~360–390px wide) **from day one**, and this applies to
every future page/component too — responsiveness is not a follow-up pass. Mobile-first: build the narrow
layout first, then widen with Tailwind's `md:`/`lg:` breakpoints, rather than designing wide and bolting on
a mobile fallback.

The app shell's own fix is the reference pattern to copy for any future off-canvas need: `AppLayout` holds
`isMobileMenuOpen` state (the nearest shared ancestor of the header and the drawer) and passes it down —
`AppHeader`'s hamburger `IconButton` (`md:hidden`, `onMenuButtonClick` prop) opens it; the desktop
`TopNavMenu` is `hidden md:flex` and `SideMenu` renders the same menu content inside `shared/ui`'s `Sheet`
(an off-canvas drawer, `md:hidden`) for mobile, both driven by the store's menu so the two never drift.
`Sheet` is a generic, reusable primitive (built on Radix Dialog, same pattern as `Dialog.tsx` — focus-trap/
ESC-close/scroll-lock/ARIA for free) — reach for it for any future off-canvas panel (filters, notifications)
rather than writing a bespoke drawer.

`Sheet`'s slide direction uses **logical, RTL-aware classes**: `data-[state=...]:slide-in/out-from-left`
plus an explicit `rtl:` override to the opposite side — CSS transforms do not auto-flip with `dir` the way
logical properties (`start`/`end`, `ps`/`pe`, `border-e`) do, so any future transform-based animation needs
the same explicit `rtl:` treatment, not just a logical-property class.

When verifying responsive behavior, don't rely on `mcp__claude-in-chrome__resize_window` — confirmed
non-functional in this environment (reports success but `window.innerWidth` never actually changes).
Use Playwright's `page.setViewportSize()` inside an e2e spec instead (see `e2e/chrome.spec.ts`), which
reliably launches an isolated viewport.

## Dynamic menu — security rule

The app never bundles a static full menu/page list. `entities/menu` + `widgets/TopNavMenu`,
`widgets/SideMenu` **and `widgets/FloatingNavMenu`** render **purely** from `GET /me`'s response
(the shared permission filter is `features/visible-menu`; `rights` mapped to
permissions + `menu`, both already filtered server-side to what the caller may see — see the Auth
section). Never reintroduce a static nav-config file — an unauthorized user must not be able to
enumerate the app's pages by inspecting the client bundle.

## Footer — hard rule

The app has exactly **one** thin footer (`widgets/AppFooter`), mounted **once** in `app/layout/RootLayout.tsx`
(the element every top-level route renders under - login, the authenticated `AppLayout` shell, and the
catch-all - see `app/router/index.tsx`). Never mount a second `AppFooter` inside `AppLayout` or a page - that
would duplicate it on authenticated routes. Inside the authenticated shell `AppLayout` offers a slot at
the foot of its content column (`app/layout/footerSlot.ts`) and RootLayout portals the one footer
into it, so the sidebar runs down to the screen's foot and the footer sits under the page only.
(Chromeless routes and focus mode don't violate this: RootLayout
collapses the still-mounted footer to zero height rather than unmounting or re-mounting it - see the
Chromeless routes note in the Routing section.) Layout: copyright icon (lucide `Copyright`, not the `©`
character) + `Vitronic Machine Vision LLC` on the start side, then - signed in only - the application's
status cells, and `ViTIP.One` + the app version on the end side (no user name - the header's avatar shows
who is signed in). The status cells are the application's: it passes an element as
`createFrameworkRouter({ footerStatus })`, usually built from `FooterStatusBar` (`widgets/AppFooter`) - a
cell per status (icon + value, tone neutral / warning / critical on the `--footer-*` tokens, a menu of
actions or an `onActivate`; `end: true` puts a cell at the end, beside the version), collapsed into one
button below `md`. The version comes from `__APP_VERSION__`, a Vite `define` in `vite.config.ts` that reads
`package.json`'s `"version"` at build time (declared in `vite-env.d.ts`) - never hardcode or duplicate the
version string here, per the Versioning hard rule above. The company name and product name are fixed
brand/legal-entity constants (not translated), and **every brand string in the app is single-sourced from
`shared/config`'s `brand`** (`src/shared/config/brand.ts` - company name, product name, header wordmark,
login title; the product name is runtime-configurable via `APP_NAME`): this codebase is a reusable
framework base, so never write a brand name as a string literal at a call site - a rebrand must stay a
one-file change (plus the `BrandLogo` assets).

Because `RootLayout` reserves footer height above every route, page-level root containers use `h-full`/
`min-h-full` (to fill the space `RootLayout` gives them), never `h-dvh`/`min-h-dvh` (which would double-count
the footer's own height and either clip content or add a stray scroll gap) - see `AppLayout`,
`pages/login`, `RouteErrorBoundary`, and `AuthBootstrapSkeleton` for the reference pattern.

## Testing

Vitest + React Testing Library + MSW (network-level mocking, Vitest/Node only — see below) + Playwright
for e2e.

- `src/test/mocks/{handlers,server}.ts` — MSW handlers for Vitest (Node, via `msw/node`'s `setupServer`).
  This is the only place MSW runs in this project.
- **No browser-side mocking**: a Service Worker intercepts _every_ fetch a controlled page makes, not
  just the ones it has handlers for — a previous `pnpm dev`-only MSW Service Worker mocking `GET /me`
  silently broke the real Keycloak OIDC calls it was supposed to merely pass through, despite
  `onUnhandledRequest: 'bypass'`. `pnpm dev` now always talks to a real backend and real Keycloak —
  see the Auth section's `AUTH_MODE` for the one remaining case (Vitest/Playwright, not interactive
  `pnpm dev`) that still needs a fake session with no live Keycloak. Full incident and the options
  considered: `docs/decisions/no-browser-side-api-mocking.md`.

**When to add an e2e spec (judgment call, not mechanically enforced):** unlike unit tests — where every
`src/pages/*` folder is _hard-gated_ by `pnpm test:enforce-pages` — e2e coverage is deliberately NOT
"one spec per page." Keep `e2e/` small and high-value (testing pyramid: few, focused, expensive-but-reliable
tests), not exhaustive. Add or extend an e2e spec when a change introduces or materially alters a **critical
user journey** — a real multi-step flow a user completes end-to-end (login, a core CRUD workflow, checkout-
equivalent) — not for every incidental page or component change; those are already covered by unit/component
tests. Two exceptions that ARE closer to mechanical, because they're cheap and page-agnostic rather than
journey-specific: extend `e2e/chrome.spec.ts`'s theme/language-style dark-mode/RTL checks and
`e2e/accessibility.spec.ts`'s page list when a **new page** ships, since both just need one more `page.goto`

- assertion per page, not a new bespoke flow.

## Maps & real-time data (Command Center) — decided architecture

The generic mechanics layer is built (`shared/ui`'s `Map`/`Map3D`/`mapStyles`, `shared/api`'s
`createHubConnection` — see the UI Components page's "Maps" tab for a live demo of all of it); no
Command Center feature consumes it yet. Documented because the decisions were made while
researching two legacy Vitronic codebases being merged into this platform
(`Azure.ViTIP.RRM/RRM.Web`, `ViTIP.ITS/ViTIP.ITS.Web`), and shouldn't need re-litigating once
Command Center work starts.

**`widgets/BaseMap` is the one base map every map-bearing page renders through — hard rule
(V1.25.0).** It resolves the single `env.mapBaseLayer` config (`MAP_BASE_LAYER`/
`VITE_MAP_BASE_LAYER`: `osm`|`esri`|`mapbox`, default `mapbox`) into the correct renderer, so no
page hand-rolls the engine/fallback ladder itself — that ladder used to live inline in
`pages/dashboard/HomeMap.tsx`; it's now `BaseMap`'s job and `HomeMap.tsx` is a thin adapter
(markers + demo data only) over it. Any future map-bearing page composes `<BaseMap>` the same way
instead of reaching for `Map`/`Map3D` directly.

**The VITIP map style (V2.5.0) is the default look.** `MAP_TILE_URL` may name OpenStreetMap vector
data in the OpenMapTiles layout - a TileJSON address or a `.pbf` / `.mvt` template
(`mapTileKind` `vector`) - which MapLibre draws with `createVitipStyle` (`shared/ui/vitipMapStyle.ts`):
only land, water, roads by class (motorway/trunk, primary, secondary, minor/tertiary, dashed
path/track/service) and district names (`place` suburb/quarter/neighbourhood, English), after the
RRM monitoring design's map palette, with its own navy dark palette (not the CSS filter). Hidden on
purpose: buildings, land use / cover, parks, street names, POIs, house numbers, boundaries. Labels
need glyphs: `MAP_GLYPHS_URL`. The dev default for both is OpenFreeMap (no key, online only); a dark
site serves its own from tileserver-gl (an OpenMapTiles `.mbtiles` for the area, e.g. built with
Planetiler). Leaflet can't draw vector data, so for a vector source it shows OSM's images
(`OSM_RASTER_TILE_URL`, filtered in dark mode) - until tileserver-gl's raster endpoint renders the
same style for it. Arabic labels need MapLibre's RTL text plugin - not added yet.

**Drawing (V2.7.0): `BaseMap`'s `drawing` prop, with Terra Draw.** A page that lets the user draw or edit a shape (a zone's geofence) passes `drawing` (`MapDrawing`: polygon, mode `draw` / `edit` / `view`, `onChange`) - never a drawing library of its own. Terra Draw has adapters for both engines, so drawing works on a GPU-less site too (mapbox-gl-draw, which needs MapLibre's own controls and layers, would not); it and its adapters load only once a page draws (`lib/terraDraw`, a dynamic import in `useMapDrawing`). In `view` the shape is one more polygon. Drawing starts once the style is in - MapLibre's `isStyleLoaded()` also waits on tiles, which a vector map keeps loading, so `idle` starts it too - and starts over on a theme switch (a new style drops its layers).

**The engine is chosen per machine, not configured (V2.4.0): MapLibre with a GPU, Leaflet without.**
`BaseMap` draws with MapLibre (`Map3D`, lazy chunk) wherever `isWebglSupported()` finds
_hardware_ WebGL2 — it asks for `failIfMajorPerformanceCaveat`, so software WebGL (SwiftShader, a
GPU-less VM / RDP desktop) counts as none — and with Leaflet (`LeafletBaseMap`) everywhere else:
the same base, offline-capable, drawn without a GPU, so a GPU-less dark site never gets a slow or
blank map. Markers (status dots, clusters, numbered / hollow discs), `lines`, `fitTo` and the
popup are plain data both engines draw the same; `children` are Leaflet-only extras. `BaseMap`
speaks the tiles' own zoom levels on both engines (MapLibre's are one lower for 256px tiles; it
converts in and out). `MAP_BASE_LAYER` picks the base, not the engine:

- `osm`: `env.mapTileUrl` (`MAP_TILE_URL`) — tiles, or an ArcGIS MapService as the whole base
  (Leaflet's `DynamicMapLayer`; MapLibre draws its `export` endpoint as tiles,
  `arcgisExportTileUrl`). On MapLibre a flat raster style (`createRasterStyle`); on Leaflet the
  tile layer. Dark mode is Leaflet's CSS filter on both, so both look the same (below).
- `esri`: the same base with `env.mapEsriDynamicUrl`'s ArcGIS Server MapService laid over it
  (Leaflet's lazy `DynamicMapLayer`, or its export tiles on MapLibre) — dark-site-safe when pointed
  at a customer's on-prem server.
- `mapbox` (default, V1.25.1): MapLibre's tilted 3D camera with real building extrusion, needing
  `env.mapboxAccessToken` (internet-dependent, sales-demo capability) and a raster `MAP_TILE_URL`
  (an ArcGIS base wins). Without a token it is the `osm` raster map; without a GPU, Leaflet.

Unrecognized `MAP_BASE_LAYER` values degrade to `osm` (not `mapbox`) — a typo should never
silently escalate into attempting a GPU/internet-dependent path.

- **2D map (the GPU-less engine): `Map` — Leaflet + react-leaflet.** DOM/Canvas-based, no GPU
  dependency — `BaseMap`'s engine wherever there is no hardware WebGL2, so per the Deployment
  environment rule above every map feature must keep working on it. Compose markers/popups/layers as children using react-leaflet's own primitives.
  A `dark` prop applies a CSS filter (`Map.css`, ported from the legacy `RRM.Web` app) over the
  _same_ tile source rather than switching to a different dark tile provider, so the dark theme
  stays just as offline-capable as the light one.
  - **ArcGIS Server layers (V1.24.0)**: `esri-leaflet` + `react-esri-leaflet` (verified peer-compatible
    with react-leaflet 5/React 19; pnpm warns about their other optional plugin peers — ignorable
    unless a plugin component is actually imported) compose as `Map` children like any react-leaflet
    primitive, e.g. `<DynamicMapLayer url={env.mapEsriDynamicUrl} />` (see the UI Components Maps-tab
    demo, and `widgets/BaseMap/ui/EsriDynamicLayer.tsx` for the `mapBaseLayer: 'esri'` path — both
    render the same primitive). Config: `MAP_ESRI_DYNAMIC_URL`/`VITE_MAP_ESRI_DYNAMIC_URL` — a
    customer's on-prem ArcGIS Server is dark-site-safe (inside their network); the env.ts default is
    Esri's public sample server, dev/demo-only. The react-esri-leaflet layer is Leaflet-only;
    on MapLibre `BaseMap` draws the same service from its `export` endpoint as raster tiles
    (`arcgisExportTileUrl`) instead. `BaseMap` reaches `DynamicMapLayer` via its own `React.lazy()` (mirroring `Map3DView`'s
    pattern) so `esri-leaflet` only downloads for sites that actually configure `esri` — it's
    deliberately NOT pinned in `vite.config.ts`'s `manualChunks`: pinning it to its own chunk made
    Rolldown absorb leaflet core into it (see the comment there); default chunking isolates each
    lazy import into its own chunk instead.
- **GPU map: `Map3D` — MapLibre GL JS + react-map-gl.** `BaseMap`'s engine on GPU machines: flat
  over raster tiles, or a tilted camera for the Mapbox demo style (not a true 3D engine - no
  Cesium/deck.gl/Three.js). Feature-detected via `isWebglSupported`
  (`shared/lib`) before ever rendering, and its implementation (`Map3DView.tsx`) is loaded via
  `React.lazy` and deliberately **not** exported from shared/ui's barrel, so `maplibre-gl`/
  `react-map-gl` code-split into their own chunk instead of bundling into every page — a GPU-less
  deployment never downloads it. Never make MapLibre a hard dependency of a map view — reach it
  through `BaseMap`, which falls back to Leaflet.
  - **Offline-safe style (`createRasterStyle`, `mapStyles.ts`)**: a plain raster style over
    `env.mapTileUrl` (and an ArcGIS service's export tiles) — no vector data or glyphs, works
    anywhere the tiles do. `BaseMap`'s style on MapLibre for `osm` / `esri`, and for `mapbox`
    without a token; its ground before the tiles is OSM's land colour (`RASTER_LAND_COLOUR`).
    Its dark mode is Leaflet's look exactly: the **same CSS rule** in Map.css filters Leaflet's
    tile images and MapLibre's canvas (`.map-dark-canvas .maplibregl-canvas`, `Map3D`'s
    `darkTiles`), so the filter string lives once and a theme switch is a class toggle - no tile
    reloads. That is why lines are SVG over the canvas (`LineOverlay`), not a MapLibre line
    layer: on the canvas the filter would tint them. Rejected on the way, don't retry: MapLibre's
    raster paint (saturation / contrast / hue can't reproduce the CSS filter chain - it looked
    visibly different), and filtering each tile through a custom protocol (a canvas filter + PNG
    re-encode per tile on the main thread - tiles took 10 s+ to fill and zooming stuttered). An
    ArcGIS map keeps the server's own colours in dark mode on both engines - any ArcGIS URL, a
    MapService root or its cached `tile/{z}/{y}/{x}` (`isArcGisMap`). The first view opens on the centre and
    glides to `fitTo` (800 ms) once the style is in, like Leaflet's animated fit.
  - **Online demo style with real building extrusion (`createMapboxDarkStyle`, `mapStyles.ts`)**:
    ported layer-for-layer from `RRM.Web`'s `MapView3D.jsx` `DARK_STYLE` — dark basemap +
    `fill-extrusion` buildings colored by real height (e.g. Burj Khalifa), sourced from Mapbox's
    hosted `mapbox.mapbox-streets-v8` vector tileset. This **requires internet access and a Mapbox
    access token** (`env.mapboxAccessToken` / `VITE_MAPBOX_ACCESS_TOKEN`, gitignored `.env.local`
    only — never commit a real token) and is therefore a sales-demo capability, not something a
    dark site can rely on, per the Deployment environment rule above. `createMapboxTransformRequest`
    patches internal tile/glyph sub-requests that don't otherwise carry the token forward.
    `createMapboxDarkStyle` returns `null` when no token is configured so callers can show a
    fallback instead of a broken map.
- **Offline tiling**: point `env.mapTileUrl` at self-hosted OSM/Esri tiles (e.g. PMTiles — Protomaps
  single-file tile archives — served via nginx range requests, no tile-server process to run or
  patch in the field). Works for both `Map`'s raster tiles and `Map3D`'s offline-safe raster style.
- **Real-time transport: SignalR (`createHubConnection`, `shared/api/hubConnection.ts`).** For live
  vehicle/plate position pushes and events, as **one shared hub-connection factory** (mirroring
  `baseApi.ts`'s pattern), with `.withAutomaticReconnect()` actually enabled. The legacy
  `ViTIP.ITS.Web` app opened 4+ independent hub connections (one per screen) to the same hub path
  with reconnection written but commented out everywhere — a real reliability gap, not a pattern to
  repeat. Also avoid the legacy `geoview`/`mapDashboard` split (two ~3,500-line near-duplicate map
  dashboards) — build one configurable map widget/entity instead of one per screen.

## Auth

The app authenticates against Keycloak **directly**, via the OIDC Authorization Code + PKCE flow —
`one-app`'s `One.Bff.Api` is a JWT Bearer resource server (validates the access token, never issues
one itself), not a session-cookie BFF. `shared/api/authClient.ts` wraps `oidc-client-ts`'s
`UserManager` behind a narrow `AuthClient` interface (`getUser`/`signinRedirect`/
`signinRedirectCallback`/`signinSilent`/`signoutRedirect`) — every other file in the app depends on
that interface, never the raw `UserManager`, which is what lets `AUTH_MODE=mock` (`shared/config/env.ts`)
swap in a same-shaped fake session with no Keycloak reachable at all — used by Vitest and Playwright
(`.env.test`), not by interactive `pnpm dev` (which always runs `AUTH_MODE=keycloak` against a real
realm; see the Testing section for why browser-side mocking of the paired `/me` response was removed).
MSW's Service Worker cannot intercept a top-level cross-origin navigation to the realm's hosted login
page even where it does run, so partial network mocking was never an option here the way it is for a
normal API call.

Access token lives in memory only (`src/shared/api/tokenStorage.ts`), never `localStorage`/`sessionStorage`
(OWASP — readable by any injected script; enforced project-wide by `eslint.config.js`'s
`no-restricted-globals`/`no-restricted-properties`, with scoped overrides for `theme-toggle`/
`nav-menu-style`'s UI-preference persistence) — `oidc-client-ts` is configured with an
explicit `InMemoryWebStorage` user store rather than its own default (`sessionStorage`) for exactly
this reason. The OIDC client's PKCE `code_verifier`/`state` _do_ need `sessionStorage` (they must
survive the full-page navigation to Keycloak and back) — `authClient.ts` is the one file with a scoped
eslint override for that, same pattern as `theme-toggle`/`nav-menu-style`'s override for UI-preference
persistence. `automaticSilentRenew` is deliberately **off**: `shared/api/baseApi.ts` wraps RTK Query's
`fetchBaseQuery` with a mutex-guarded silent-renewal-on-401 flow calling `authClient.signinSilent()` —
running the OIDC client's own background renewal timer at the same time would race that mutex over the
same refresh token, and Keycloak realms commonly rotate refresh tokens on renewal, so the losing
request would get invalidated and log the user out mid-session. On renewal failure `baseApi` emits an
`'auth:logout'` event (`shared/lib/events/authEvents.ts`) rather than importing `features/auth` directly
(would violate the FSD layer direction) — `features/auth`'s `useAuthLogoutListener()` subscribes to it.

**Session restore on a hard reload tries a silent SSO iframe first (V2.6.0), falling back to a full
redirect** (decision record, with what was tried and rejected the first time around:
`docs/decisions/silent-sso-iframe-over-redirect.md`). The refresh token lives in `authClient`'s
in-memory store too, so it's gone after a
reload same as the access token — `useAuthBootstrap`'s `resolveBootSession()` finds no session via
`getUser()`. Before V2.6.0 this always meant `ProtectedRoute` bounced to `/login` and
`LoginRedirect` auto-started `signinRedirect()`, which — even with the Keycloak SSO cookie alive —
still bounced the browser's URL bar out to the realm and back for two full document loads. V2.2.1's
own note at the time called this "considered and rejected: it needs `SameSite=None; Secure`
third-party cookies and is fragile, for no benefit over the redirect here" — reversed here after
verifying against the real realm that both premises were wrong: the realm's session cookie already
ships `SameSite=None; Secure`, and a `prompt=none` authorize request never renders Keycloak's login
page at all, so its `X-Frame-Options`/`frame-ancestors` clickjacking defenses (which do apply to a
_rendered_ login page) never come into play — it answers with a bare 302, framable or not.

`resolveBootSession()` now tries `authClient.trySilentSsoSignin()` (skipped on `/auth/callback` and
`/login`, where it would race `AuthCallbackRoute`'s real code exchange or `LoginRedirect`'s own
auto-redirect) before giving up: a hidden `prompt=none` iframe against the authorize endpoint,
landing on the static `public/silent-callback.html` — never the React app, which is what
`silent_redirect_uri` defaults to when left unset (oidc-client-ts falls back to `redirect_uri`) and
exactly the bug this explicit setting exists to avoid, since `baseApi`'s 401 seam also calls
`signinSilent()` and must never spin up an iframe of its own (see `authClient.ts`'s guard requiring
a refresh token before calling it). `silent-callback.js` posts back oidc-client-ts's own internal
message shape (`{ source: 'oidc-client', url, keepOpen }`) — pinned by
`silentCallbackContract.test.ts` so a library upgrade that renames it fails loudly instead of
silently degrading every refresh back to the redirect. Bounded to 3 seconds
(`silentRequestTimeoutInSeconds`) so a failed probe adds no more than that before falling through to
the pre-V2.6.0 behavior — but that bound is only a ceiling, not a guarantee of "fast": a clean
`login_required` answer (no SSO cookie) resolves in well under a second, while a probe that never
completes at all (blocked third-party cookies, a CSP block, an unregistered/misconfigured redirect
URI, a dev-only self-signed certificate the iframe gets no interstitial bypass for) burns the _full_
3 seconds on every single refresh before falling through — this is exactly why `AUTH_SILENT_SSO` is
a real kill switch and not just a nice-to-have, and why a new deployment's realm-side redirect-URI
registration (see below) must be confirmed working, not assumed. A `window.self !== window.top`
guard in `trySilentSsoSignin` prevents any misconfiguration of `silent_redirect_uri` from ever
nesting this probe inside itself. Configurable off via `AUTH_SILENT_SSO`/`env.silentSso` (default
on) for a deployment whose realm/CSP can't support it.

**Realm-side prerequisite, easy to miss**: every origin this app is served from must have its own
`/silent-callback.html` registered as a Valid Redirect URI on the Keycloak client (in addition to
the existing `/auth/callback` one) — Keycloak answers an unregistered one with `Invalid parameter:
redirect_uri`, which is exactly the "iframe never completes" failure mode above, silently costing
the full 3-second bound on every refresh until it's fixed. Confirmed hitting this against the lab
realm while building this feature — a `/*` wildcard on the client's Valid Redirect URIs covers it
automatically; an exact-URI allowlist needs each origin added by hand (both `http://localhost:5173`
and `http://localhost:8090` needed adding here).

**Plain-HTTP deployments need the CSP's `upgrade-insecure-requests` gone — it already is (V2.6.0),
but this is the reason, since it's exactly the kind of interaction nobody would think to check
twice** (decision record: `docs/decisions/csp-drop-upgrade-insecure-requests.md`). That directive
silently rewrites any `http://` URL the page references to `https://`
before fetching it, including the iframe's own redirect target — confirmed directly against this
repo's own `pnpm docker:up` container: Keycloak correctly redirected the iframe back to
`http://localhost:8090/silent-callback.html` with a real authorization code, but the browser
silently upgraded that to `https://localhost:8090/...` first, and nothing listens on HTTPS on that
port, so the request failed and the probe timed out on every refresh with **no visible error at
all** — it looked identical to the redirect-URI-registration failure above, just for a completely
different reason. `pnpm dev` never shows this class of bug either, since Vite's dev server sends no
CSP header at all. The directive is gone from `nginx-security-headers.conf.template` for exactly
this reason — it provided no real protection to begin with (nothing to "upgrade" on an all-HTTP
deployment; a no-op on a genuine end-to-end HTTPS one, since every URL this app references is
already derived from `window.location.origin`) — and `scripts/check-security-headers.ts` asserts
its absence so it can't quietly come back.

This required loosening the app's own framing headers: `X-Frame-Options` went `DENY` → `SAMEORIGIN`
and CSP's `frame-ancestors` went `'none'` → `'self'`, plus a new `frame-src ${CSP_FRAME_SRC}`
(derived from `KEYCLOAK_AUTHORITY`'s origin, see `docker-entrypoint.d/10-default-csp.envsh`) — see
`nginx-security-headers.conf.template`'s own comments. Neither is a clickjacking regression: only
same-origin content can ever frame this app, and Keycloak's own login page ships the equivalent
`SAMEORIGIN`. `scripts/check-security-headers.ts` asserts the live values (not just presence),
since `pnpm dev` sends no security headers at all and would never catch a regression here — only
the Docker image would, silently, in production.

The fallback path is otherwise unchanged from before V2.6.0: `ProtectedRoute` bounces to `/login`,
and `LoginRedirect` **auto-starts `signinRedirect()` on mount** (V2.2.1 — the SSO "login-required"
pattern; it was a manual button click before, which turned every hard refresh into an extra manual
step) — if the Keycloak SSO cookie is still alive (but the silent probe didn't run or failed for a
reason other than "no session", e.g. `AUTH_SILENT_SSO=false`) this round-trip shows no visible
login screen at all. While the auto-redirect is in flight `LoginRedirect` renders a centered
`BrandLoader` instead of the login card — the same loading signature `AuthBootstrapSkeleton`
(before it) and `AuthCallbackRoute` (after it) show, so a refresh reads as one continuous loading
state rather than flashing a login page the user never interacts with. The auto-start is
keycloak-mode-only (mock mode keeps the clickable card so /login stays a scannable page for the
a11y/theme/RTL e2e checks), fires once per mount, and drops back to the card with the manual button

- error text if the redirect fails — never a redirect loop.

**Dev-only Keycloak proxy (V2.2.1)**: under `pnpm dev`, `authClient.ts`'s `buildDevMetadata()`
replaces OIDC discovery with static metadata (Keycloak's endpoint layout is fixed per realm) and
routes every background-channel endpoint (token exchange/refresh, JWKS, userinfo, revocation)
through the Vite dev server's `/__keycloak` proxy (`vite.config.ts`, `secure: false`) instead of
fetch()ing the realm directly — Chrome refuses background fetch()es to a host with a self-signed
no-SAN certificate even when the cert is in the OS trust store (top-level navigations get the
interstitial "proceed" bypass; fetch() does not), which broke dev login against the lab realm.
Top-level navigations (authorize, end-session) still go to the realm directly — Keycloak's login
page and SSO cookies must live on its own origin. The V2.6.0 silent-SSO iframe's authorize request
is the same kind of direct-to-realm request (it can't be proxied — the SSO cookie belongs to the
realm's own origin and would never be sent to the dev server's `localhost`), so it inherits the
same self-signed-certificate risk as those top-level navigations, but a hidden iframe gets no
interstitial "proceed" bypass the way a top-level navigation does — expect `AUTH_SILENT_SSO=false`
to be the practical answer for `pnpm dev` against a self-signed lab realm, verified per-environment
rather than assumed. Production builds use normal discovery and talk to Keycloak directly; a real
deployment needs a properly-issued certificate, at which point the silent-SSO iframe also works.

`GET /me` (`one-app`'s `UserController`) returns identity claims, resolved AAP rights, and the
caller's rights-filtered navigation menu in one response — `features/auth/model/mapMeResponse.ts` is
the one place that gets mapped onto the app's `User`/permission/menu shapes (every identity field is
nullable, since the backend derives them from access-token claims that aren't guaranteed present).
A valid Keycloak session whose `/me` call nonetheless fails resolves `entities/user`'s `AuthStatus` to
`'profileError'`, not `'unauthenticated'` — `ProtectedRoute`/`CatchAllRoute` render
`ProfileErrorScreen` for it instead of bouncing to `/login`, which would otherwise just re-trigger a
Keycloak sign-in that silently succeeds via SSO and fails at `/me` again — an invisible loop.

## Error reporting

Every error path in the app funnels through one seam: `reportError(error, context?)` (`shared/lib`,
`shared/lib/errorReporting/reportError.ts`). It only `console.error`s in dev today — no real provider
(Sentry etc.) is wired up yet — but every call site already routes through it, so plugging one in later is
a one-file change instead of hunting down every catch block in the app. Current call sites: `ErrorBoundary`
(`componentDidCatch`), `RouteErrorBoundary` (router-level errors, see Routing above),
`rtkQueryErrorLogger` (`src/app/model/rtkQueryErrorLogger.ts` — an RTK middleware matching
`isRejectedWithValue`, concatenated into the store alongside `baseApi.middleware`; this is the standard RTK
Query pattern for centrally logging every injected endpoint's rejected query/mutation instead of a
try/catch per caller), and `installGlobalErrorReporting()` (`shared/lib`, called once from `main.tsx`) for
`window.onerror`/`unhandledrejection` — errors thrown outside React's render pass entirely. Route any new
top-level error-catching code through `reportError` rather than a bare `console.error`.
