# Migration summary

**State (24 Nov 2026): foundation done (M1, M2) and M3 (kit primitives, table toolbar and panels, menus and icons on framework components; shared legacy classes on framework tokens); M4 (dashboards), M5 (clients, tickets and related modules), M6 (commercial modules, quality, Reporting Center) and M7 (organization, administration, sign-in): every page runs in the VITIP.ONE shell and every button is a framework Button. Clean-up (M8) open.**

- The SPA runs on `@vitip/web-framework` 2.8.0 (VITIP.ONE `48b887e`): framework providers, store, router, i18n, theme, header, top nav, section rail, progress bar and footer.
- The hub keeps its sign-in, API layer, React Query and rights checks (D-M1). The menu comes from the server (`GET /me.menu`, D-M2).
- Every existing page works inside the new shell. Through the kit, all pages already use framework badges, state messages, dialogs, toasts, tabs, form fields, check boxes and pager; the table toolbar, its filter and column panels, the action menus and every icon are framework too, and page buttons, panels, notices and record views take the framework look through a temporary styling bridge. The dashboards use framework buttons and framework (ECharts) trend and donut charts; the linked bar charts stay the hub's own on purpose (KNOWN_ISSUES #20). Other modules' layouts are still the hub's own until M5-M7.
- Not production ready: pages not migrated, entry chunk over budget, Playwright and the full SQL suite not run, npm instead of pnpm (KNOWN_ISSUES.md).
