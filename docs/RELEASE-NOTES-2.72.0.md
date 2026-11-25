# TIO Operations Hub 2.72.0

Prepared 25 November 2026. **Database change:** run `database/01-schema.sql` before deploying. It adds migration `SystemAdministratorRole` (A127). The VITIP.ONE migration itself adds no database change.

- **New user interface on the VITIP.ONE framework** (A128, owner request). The whole web interface now runs on `@vitip/web-framework` 2.8.0, the framework of the other VITIP.ONE applications, vendored in `src/web/framework` (VITIP.ONE commit `48b887e`).
  - VITIP.ONE shell: header with the top navigation, section rail on the left, footer with search (Ctrl+K), unread notifications and What's new. The menu comes from the server (`GET /me` → `menu`), filtered by the same rights as before.
  - **Dark theme by default**, as the other VITIP.ONE applications; light mode is one click away in the account menu (top right).
  - Every page uses the framework's buttons, menus, badges, dialogs, tabs, form fields, check boxes, pager, toasts and icons; table toolbars, their Filter and Columns panels and row menus are framework components. Filtering, sorting, paging, export and every link work as before.
  - Dashboards: trend and donut charts are framework (ECharts) charts. The bar, column and part-to-whole charts stay the hub's own because every bar opens its records.
  - **Client Map** rebuilt on the framework map: the map fills the page, clients are markers coloured by status (clustered when close), client countries are shaded by the chosen layer, and the country list and details float over the map.
  - Sign-in is unchanged (Forms or Windows); the framework's *Log out* ends the hub session.
- **Built-in System Administrator role** (A127). One immutable all-access role; first-administrator setup, directory bootstrap and TioAdmin are provisioned under it. Its holders may reset any account's password. See DECISIONS.md A127 for the upgrade.

**Rights, configuration and seed data.** No new right, setting or list for A128; the menu uses the existing rights. A127: see DECISIONS.md.

**Deployment notes.**
- The API serves `/env.js` (anonymous, never cached: the map tile settings, the same values as `GET /me`). The Content-Security-Policy now allows the configured map tile origin (`App:MapTileUrl`) in `connect-src` as well as `img-src`. For the VITIP map style with English labels, point `App:MapTileUrl` at the site's own tile server.
- Building a package needs **Node.js 24.15 or later** (`build/Build-Release.ps1` checks it).
- Users' browsers keep their theme choice; the first visit opens in dark mode.

**Known limits.** See `docs/framework-migration/KNOWN_ISSUES.md` (styling bridge still in use for some legacy markup; Playwright specs updated for the new interface in this release; framework header search/bell are placeholders, so search and notifications are in the footer).
