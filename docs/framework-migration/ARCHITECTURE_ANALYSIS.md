# VITIP.ONE migration: architecture analysis

Date: 24 Nov 2026. Branch: `feature/vitip-one-framework-migration` (worktree `.local/worktrees/vitip-one`, cut from `main` at `a016b7a`).

## 1. VITIP.ONE (reference)

| Item | Finding |
|---|---|
| Repository | `https://gitlab.com/Vitronic.ae/vitip.one.git`, cloned read-only into the session scratch folder (never into this repo, never modified). |
| Commit used | `48b887e57d5472c53fc510caf0256051405bf4e4` (branch head, "fix(diagnostics): make TaskType a plain union"). |
| What it is | `vitip-web-template` 0.9.17: an **application template** plus the reusable framework package **`@vitip/web-framework` 2.8.0** in `framework/`. The template is already carrying a full demo application (command center, HTM, VMS, diagnostics...), much of it on sample data. |
| Intended consumption | Each application is its own repo; `framework/` is attached as a **git submodule** of the `one-web-framework` repository and consumed **from source** as a pnpm workspace package, pinned exactly (`"@vitip/web-framework": "workspace:2.8.0"`, checked by `check-framework-pin`). Temporarily the submodule is detached and `framework/` is vendored as plain files (framework `CLAUDE.md`). No npm publish, no build step. |
| Toolchain | Node >= 24.15, **pnpm >= 11** (engine-strict), TypeScript 6, Vite 8, `@vitejs/plugin-react` 6, ESLint 10 (shared config with FSD, i18n, jsx-a11y and style-discipline rules), Steiger (FSD lint), knip, Prettier, Vitest 4 + RTL + MSW, Playwright + axe, commitlint/husky, SonarQube. 7-day supply-chain cooldown in `pnpm-workspace.yaml`. |
| UI stack | **Tailwind CSS v4** + `tw-animate-css`, **Radix UI** primitives, `class-variance-authority`, `tailwind-merge`, `lucide-react` icons (dynamic by kebab name), `sonner` toasts, `@tanstack/react-table` + `react-virtual` (DataTable), **ECharts 6** charts, Leaflet/MapLibre maps, `react-day-picker`. |
| Architecture | **Feature-Sliced Design**: `app → pages → widgets → features → entities → shared`, one-way imports, enforced by Steiger. App code imports the framework only through package subpaths (`@vitip/web-framework/ui`, `/lib`, `/app`, `/widgets/<x>` ...); the framework's `@/` alias is forbidden in app code. |
| Shell | `createFrameworkRouter({ authenticatedRoutes })` owns `/login`, `/auth/callback`, the protected shell (`AppLayout`: `AppHeader` with **top-nav** menu, mobile drawer, floating nav, `SectionRail`, breadcrumbs strip, `PageProgressBar`, footer status slot, side-panel slot) and the catch-all. Pages are declared with `pageRoute({ path, page, Skeleton })` (lazy chunk + skeleton). |
| Menu | **Server-driven**: `GET /me` returns `{ subject, name, email, rights[], menu: MenuNode[] }`; the shell renders the menu only from that response (no static page list in the bundle). `MenuNode` = id, `labelKey` (i18n key), lucide icon, route, `requiredPermission`, children, `submenu: 'bar' | 'sidebar'`. |
| Auth | **Keycloak OIDC Authorization Code + PKCE only** (`oidc-client-ts`), bearer token in memory, silent SSO iframe, refresh via mutex in `baseApi`. `AUTH_MODE=mock` exists for Vitest/Playwright only. `AppProviders` has a `staticSession` prop (fixed user/permissions/menu, no IdP) documented as "an application never sets this". |
| State / API | Redux Toolkit store from `createFrameworkStore()`; RTK Query `baseApi` (bearer + `X-Requested-With`, 401 → silent renew → logout event). SignalR `hubConnection` helper. |
| Theme | `theme.css` tokens (`--ds-light-*` / `--ds-dark-*`), **light and dark** via `data-theme`, square corners (`--radius: 0`), brand overrides from a published branding entity, theme-init script served by the `frameworkPublicFiles()` Vite plugin. |
| i18n | i18next with `en` and `ar` (RTL), mandatory: every `t()` carries a default string; key parity between locales is a build gate. |
| Rules | `docs/UI-RULES.md` (819 lines): 360 px → 3840 px responsiveness, `rem`-only type, `<Typography>` instead of raw `text-*`, framework surfaces instead of raw `rounded-*`, one page test per page (`test:enforce-pages`), `reportError()` for errors, zod form factories. |
| Deployment | Docker (nginx with security headers/CSP template, `env.js` generated at container start), GitLab CI. |
| Licence | Private (`"private": true`), internal corporate framework; no licence file. Its dependencies are MIT/Apache/BSD (mapbox-gl not used; MapLibre BSD). |

## 2. TIO Operations Hub (current)

| Item | Finding |
|---|---|
| Version | 2.71.0 (+ A127 on `main`). |
| Backend | ASP.NET Core API (`src/TioHub.Api`), SQL Server, EF migrations, served from IIS; the SPA is built into `wwwroot`. |
| Auth | **Server-side cookie session**: Forms (hub-held passwords), Windows (Negotiate through IIS) or Development scheme (`Security/SignIn.cs`, `Program.cs`). The SPA calls `/api/me` with `credentials: 'same-origin'`; no tokens in the browser. Reserved owner account TioAdmin (A125). |
| Authorization | Rights bitmask (`Right` enum), roles, scoped exceptions, `HoldsAllRights`; server enforces on every endpoint; UI hides with `useCan(...)`, `rightsRequirements.json`, `pageRights`. |
| Frontend | React 19.3, react-router 8.3, **TanStack Query 5**, Vite 7.3, TypeScript 5.9, **npm**, Sass. ~1.7 MB of TS/TSX in `src/web/src` (123 files; the largest pages are Dashboards, Clients, Reports, Inventory, Admin, Contracts). |
| Current framework | **VtWebGuiFramework 4.0.0-rc.5** vendored (`src/web/vendor`, A68): frame CSS modules, TabBar, StatusMarker, ValueField, Spinner, DataTable, VtWebGuiIcons (366 icons). Facade in `src/vt`; hub kit in `src/ui` (kit, recordView, pickers, charts, FilterBar, SelectSearch, Shell, SearchPalette, NotificationBell, LeafletMap). Hand-built SVG charts. |
| Routes | ~80 routes in `App.tsx` (`createBrowserRouter`), lazy page chunks, `AdminRoute` guards, sub-routed report center and dashboards. |
| Navigation | Static, permission-filtered model in the SPA (`Shell.tsx`), top links + first sidebar per section, command/search palette, notification bell, What's New. |
| Styling | `tokens.scss` generated from VtWebGuiFramework defines, `kit.scss`, `frame.scss`, `app.css` + per-page CSS. **Light theme only.** English only, LTR. |
| Tests | Vitest (24 files, 296 tests), .NET xUnit (SQL-backed full suite on an isolated instance), Playwright e2e in `tests/e2e` (creates and drops `TioHub_E2E_*` databases). |
| Deployment | `build/` release scripts produce an IIS package (npm build into `wwwroot`); owner deploys; schema script per release. No Docker, no GitLab CI in this repo. |
| Known debt | Entry chunk 903 kB is over the 902 kB budget (warning). |

## 3. Gap analysis

| Concern | TIO Hub | VITIP.ONE | Gap |
|---|---|---|---|
| Identity | Cookie session (Forms/Windows/Dev) | Keycloak OIDC bearer | **Fundamental.** Adopting framework auth needs a Keycloak realm/client and JWT bearer validation in the API, and drops Windows sign-in unless Keycloak federates AD. |
| Menu | Static, rights-filtered in the bundle | Server-driven `GET /me.menu` | Needs a menu in `/me` (additive backend change) or a host-built static session. |
| Package manager | npm, Node from `.tools` | pnpm 11 workspace, Node 24 | Release scripts and the IIS package build change. |
| Language | TS 5.9, Vite 7 | TS 6, Vite 8 | Toolchain upgrade for the whole SPA. |
| Styling | SCSS + VtWebGuiFramework tokens | Tailwind v4 + Radix + theme.css | Every page's markup and CSS is rewritten. |
| Data layer | TanStack Query + `api.ts` (cookies, CSRF header, ETag) | RTK Query `baseApi` (bearer) | Keep `api.ts` + TanStack Query; framework `baseApi` is bearer-only and unused. |
| Charts | Hand-built SVG with table views | ECharts components | Rebuild charts; keep text/table alternatives. |
| Maps | Leaflet + d3-geo world map | BaseMap (MapLibre/Leaflet) | Client map can move to BaseMap; world choropleth may stay custom. |
| i18n | none | mandatory en/ar with parity gate | Every string goes through `t()`; Arabic copy needs an owner decision (machine copy vs English placeholder). |
| Theme | light | light + dark | Gains dark mode once hard-coded colours go. |
| Lint gates | tsc + vitest | ESLint/FSD/knip/prettier/page-test gates | New gates apply to migrated code. |

## 4. Risks

1. **Scope.** All ~80 routes, ~100 dialogs and ~85 tables are rebuilt in a new component model. This is a multi-week programme, not one change; it must land page by page.
2. **Auth change** touches security-critical code and the deployment (Keycloak availability on the hub's network, Windows sign-in, TioAdmin break-glass, Playwright fixtures).
3. **Framework churn.** The framework is at 2.8.0 and moves quickly; the template repo carries the framework only as a temporary vendored copy, and the canonical `one-web-framework` repository is not reachable from here.
4. **Bundle size.** Radix + ECharts + MapLibre + i18n on top of the hub; the 902 kB entry budget needs revisiting.
5. **Parallel sessions** keep changing `src/web` on `main`; a long-lived branch will need regular merges from `main`.
