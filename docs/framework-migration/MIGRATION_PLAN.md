# VITIP.ONE migration plan

Status: **draft, waiting for owner decisions D-M1 to D-M5** (section 3). Nothing is implemented in the application yet.
Inputs: [ARCHITECTURE_ANALYSIS.md](ARCHITECTURE_ANALYSIS.md), [COMPONENT_MAPPING.md](COMPONENT_MAPPING.md).

## 1. Current vs target

| Layer | Current (2.71) | Target |
|---|---|---|
| Backend, API contracts, database | ASP.NET Core, cookie session, rights | **Unchanged** (only additive changes approved by the owner, see D-M1/D-M2) |
| SPA toolchain | npm, Vite 7, TS 5.9, Sass | pnpm 11 workspace, Vite 8, TS 6, Tailwind v4, framework ESLint/Steiger/knip |
| Framework | VtWebGuiFramework 4.0.0-rc.5 (vendored) | `@vitip/web-framework` 2.8.0 at VITIP.ONE `48b887e`, consumed from source as a workspace package under `src/web/framework` |
| Structure | `pages/`, `ui/`, `vt/` | FSD: `src/web/src/{app,pages,widgets,features,entities,shared}` with app-only `@app/*` alias |
| Shell | Hub `Shell.tsx` on frame CSS modules | Framework `createFrameworkRouter` + `AppLayout` (AppHeader, TopNavMenu, SectionRail, Breadcrumbs, PageProgressBar, AppFooter) |
| Menu | Static rights-filtered list in `Shell.tsx` | `MenuNode[]` (see D-M2) rendered by the framework |
| Data | `api.ts` + TanStack Query | **Kept as is** (cookies, CSRF header, ETag/If-Match, upload progress). Framework `baseApi` unused (bearer-only). |
| Components | Hub kit + vt facade | Framework `shared/ui` (Button, Input, Select, Combobox, Dialog, ConfirmDialog, Table/DataTable, Tabs, Badge, Card, Typography, DatePickers, FileUpload, Toaster, Skeleton, charts) |
| Theme | Light | Framework light + dark |

## 2. Integration approach (recommended)

1. **Vendor the framework** at the pinned commit into `src/web/framework/` as plain tracked files, unmodified, with `framework/VENDOR.md` recording the source URL, commit and the hash of the tree. This mirrors how VITIP.ONE itself carries it today and avoids depending on GitLab at build time. Move to a submodule when the `one-web-framework` repository is reachable.
2. **Strangler migration inside one SPA.** The new framework shell becomes the app's outer frame on day one; each page is then rebuilt on framework components one module at a time. Until a page is migrated it runs inside the new shell through a temporary compatibility layer (the old kit and its CSS, scoped under a `.legacy-page` wrapper). The branch is releasable after every milestone.
3. **Keep the hub's API layer, React Query and every rights check.** Pages keep calling the same endpoints with the same payloads.
4. **No framework edits.** Gaps (cookie session, hub sign-in page, logout) are closed through the framework's public seams (`staticSession`, `authenticatedRoutes`, `footerStatus`, `sidePanel`, slots) and documented as deviations.

## 3. Decisions needed from the owner

| # | Decision | Options | Recommendation |
|---|---|---|---|
| **D-M1** | Authentication | (a) **Keep hub cookie auth** (Forms/Windows/Dev, TioAdmin): the SPA reads `/api/me`, builds the framework session from it and mounts the framework with `staticSession`; the hub's own sign-in page stays outside the framework shell. No backend auth change. Deviation: the framework says an application never sets `staticSession`. (b) **Adopt Keycloak** as the framework intends: needs a Keycloak realm/client on the hub's network, JWT bearer auth in the API, a decision on Windows sign-in (AD federation) and on TioAdmin, and new e2e fixtures. | **(a)** now; (b) as a separate, later programme if Keycloak is mandated. |
| **D-M2** | Menu source | (a) Build `MenuNode[]` in the SPA from the existing rights-filtered navigation model. (b) Add an additive `menu` (and `rights` as strings) to `GET /api/me` so the server decides, as the framework intends. | **(b)**, additive only, existing fields untouched. (a) is the fallback if no backend change is wanted. |
| **D-M3** | Toolchain | Move the SPA to pnpm 11 + Node 24 + TS 6 + Vite 8 + Tailwind v4 (required by the framework) and update the release scripts accordingly. | Yes; no alternative consumes the framework from source. |
| **D-M4** | Language | The framework enforces `t('key', 'Default')` with en/ar parity. (a) English text as both defaults and the `ar` placeholder, flagged for translation later. (b) Real Arabic copy now. (c) English only, with the parity gate switched off for the app namespace. | **(a)**: keeps the gate on with no translation work now. |
| **D-M5** | Branch | The request asks for `feature/vitip-one-framework-migration`; AGENTS.md says develop on `main`. | Branch (done), merge to `main` only with owner approval per milestone. |

## 4. Page mapping

All routes keep their paths, so bookmarks, notification links and e2e selectors by URL survive.

| Module | Current pages | Target | Milestone |
|---|---|---|---|
| Sign-in | `SignIn.tsx` | Hub sign-in on framework `Card`/`Input`/`PasswordInput`/`Button` (outside the shell, D-M1a) | M2 |
| Shell | `Shell.tsx`, `SearchPalette`, `NotificationBell`, `WhatsNew` | Framework AppLayout; palette, bell and What's New as header/side-panel slot content | M2 |
| Home dashboards | `Dashboard`, `MyDashboard`, `Dashboards` (A108/A109/A122), `ActionQueue` | FilterBar, StatItem, Card, ECharts components, DataTable | M4 |
| Clients | `Clients` (360, A113), `ClientMap`, `Environments`, `Firewall`, `Inventory` | Record view on framework surfaces, BaseMap | M5 |
| Tickets / cases | `Cases`, tickets dashboard (A123), `Escalations`, `Actions`, `Notes`, attachments | DataTable, Dialog, Tabs, FileUpload, Timeline | M5 |
| Commercial | `Contracts`, `PaymentMilestones`, `Commitments`, `Products` | DataTable, FormField forms, DatePicker | M6 |
| Quality & reports | `Quality`, `Reports` (report center A70) | Charts, DataTable, export actions | M6 |
| Organization | `Teams`, `OrganizationStructure`, `Notifications` | TreeSelect, DataTable | M7 |
| Administration | `Admin` (users, groups, settings, policies), `AccessControl`, `RoleAccessMatrix`, `RightsEditor`, `RightExceptions`, `AccessCheck`, `AccessRoleConflicts`, `UserScopeEditor`, `Configuration`, Jira admin pages | Framework forms, DataTable, Tabs, ConfirmDialog | M7 |

## 5. Milestones

| M | Content | Exit check |
|---|---|---|
| M1 | Vendor framework; pnpm workspace; TS 6/Vite 8/Tailwind; framework ESLint/tsconfig; build into `wwwroot` unchanged | Old UI still builds and passes all 296 unit tests on the new toolchain |
| M2 | Framework providers, store, router, i18n; session bootstrap (D-M1); menu (D-M2); shell slots; sign-in; legacy compatibility wrapper so every page renders inside the new shell | All routes reachable; rights hide/show as before; Playwright smoke green |
| M3 | Shared app widgets on framework parts: data table with the hub's filter/export contract (A111), record layout, dialogs, toasts, empty/error/loading states, status badges | Component tests |
| M4–M7 | Module migrations (section 4), one commit per module | Page test per page, Playwright for the module, screenshots light/dark |
| M8 | Remove VtWebGuiFramework vendor, `vt/`, old kit/SCSS, `sass`, unused packages; bundle budget; release script; docs | Full gates, full SQL suite, Playwright full run, package build |

## 6. Testing and rollback

- Each milestone: `pnpm typecheck`, `pnpm lint`, `pnpm lint:fsd`, `pnpm test`, production build; Playwright for changed modules (drops its `TioHub_E2E_*` databases); `.NET` suite only if the backend changes (D-M2).
- Rollback: see [ROLLBACK_PLAN.md](ROLLBACK_PLAN.md). `main` is untouched until the owner approves a merge; every milestone is a separate commit range.
