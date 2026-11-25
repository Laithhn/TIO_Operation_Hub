# TIO Operations Hub 2.72.0

Prepared 25 November 2026. **Database change:** run `database/01-schema.sql` before deploying. It adds migration `SystemAdministratorRole` (A127). The VITIP.ONE migration itself adds no database change.

- **New user interface on the VITIP.ONE framework** (A128, owner request). The whole web interface now runs on `@vitip/web-framework` 2.8.0, the framework of the other VITIP.ONE applications, vendored in `src/web/framework` (VITIP.ONE commit `48b887e`).
  - VITIP.ONE shell: header with the top navigation, section rail on the left, footer with quick create (+ New), search (Ctrl+K), unread notifications (the bell's pop-up opens from the footer) and What's new. The menu comes from the server (`GET /me` → `menu`), filtered by the same rights as before. The Configuration pages keep their category tree with search, at the top of the rail. Phones show the current section above the page title; the skip link is kept.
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

**Known limits.** See `docs/framework-migration/KNOWN_ISSUES.md`: the styling bridge is still in use for some legacy markup; the framework header's own search and bell are placeholders, so the hub's are in the footer; the first visit downloads more script than before (1.67 MB against at most 1.2 MB on `/clients`, framework vendor code, KNOWN_ISSUES #31); on phones the Configuration tree is not in the menu drawer (the Configuration overview is). The Playwright specs were updated for the new interface in this release.
