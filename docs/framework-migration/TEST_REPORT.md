# Test report

## Baseline (24 Nov 2026, `main` at `a016b7a`, before any change)

| Check | Result |
|---|---|
| `tsc -b --noEmit` (TS 5.9) | Pass |
| `vitest run` | Pass, 24 files, 296 tests |
| `vite build` (Vite 7, to a scratch folder) | Pass; entry chunk 903.17 kB over the 902 kB budget (pre-existing warning) |

## After M1 (new toolchain, old UI)

| Check | Result |
|---|---|
| `tsc -b --noEmit` (TS 6.0.3) | Pass |
| `vitest run` (4.1.11) | Pass, 296 tests |
| `vite build` (Vite 8.2.2) | Pass after `cssMinify: 'esbuild'` (lightningcss rejects an invalid selector in the legacy VtWebGuiFramework CSS); entry 889 kB |
| `dotnet build src/TioHub.Api` | Pass, 0 errors; no warnings from the changed files |

## After M2 (framework shell)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` (hub and framework sources under the hub's strict settings) | Pass |
| `vitest run` | Pass, 25 files, **300 tests** (4 new in `app/session.test.ts`) |
| `vite build` | Pass; entry chunk **1,181 kB** (over budget, KNOWN_ISSUES #4) |
| `scripts/check-framework-pin.mjs` | Pass (2.8.0) |
| Browser: dev server against the API on the isolated QA LocalDB (`TioHub_Preview_Claude`, fictional data, Development sign-in) | The dashboard renders in the shell; top nav and section rail come from `GET /me.menu`; navigating to Clients and a client record works; all `/api` calls return 200; no console errors apart from one 502 while the API was still starting; *Log out* in the framework account menu ends the hub session and lands on the hub sign-in page. |

## After M3 part 1 (kit primitives on framework components)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` | Pass |
| `vitest run` | Pass, 26 files, **310 tests** (10 new in `shared/ui/primitives.test.tsx`: badge tone mapping, the four empty states and the loading/error roles, dialog name/backdrop/Escape, field label/aria-invalid/aria-describedby, native select, check box, tabs selection, pager range/ends/empty) |
| `ui/dataTableColumns.test.ts` | Moved to jsdom (the framework barrel loads Leaflet, which needs `window`) with a `matchMedia` stub; its assertions are unchanged and pass |
| `vite build` | Pass; entry chunk 1,208 kB |
| Browser (same setup as M2) | Client record: framework badges; *Add → Region* opens the framework dialog with framework fields, focus in the first field, the A118 searchable owner list opens above the dialog, filters, and Enter sets the native select; Escape closes the dialog and removes the backdrop. Tickets and Teams lists render with framework badges and pager. Theme stays light. |

## After M3 part 2 (table toolbar, panels and menus)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` | Pass |
| `vitest run` | Pass, 27 files, **314 tests** (4 new in `shared/ui/menus.test.tsx`: action menu items, onClick and navigation, all-hidden menu draws nothing, row menu action does not reach the row click, toolbar popover named group and Close) |
| `vite build` | Pass; entry chunk **850.75 kB** (no size warning) |
| Browser (same setup as M2) | Clients table: toolbar on framework buttons; *Filter* opens the popover named "Clients filters" with focus on the first control; the A118 operator list opens over it and sets *Contains* without closing it; value "NTA" filters to 1 of 3; Escape closes it and focus returns to *Filter (1)*; the row ⋯ menu opens without opening the row and its *Delete* item opens the confirmation dialog (cancelled with Escape, nothing deleted). Client record: *+ Add* and *More* are framework dropdowns with the same items. |

## After M3 part 3 (icons, styling bridge, page CSS layering)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` | Pass |
| `vitest run` | Pass, 28 files, **317 tests** (3 new in `ui/Icon.test.tsx`: semantic and old framework names, unknown-name fallback, decorative vs named icon) |
| `vite build` | Pass; entry chunk **862.80 kB** (under the 902 kB budget; +12 kB for the lucide glyphs) |
| Browser (same setup as M2) | Ticket CS-1001: framework-look buttons (not upper case), *More* dropdown, pill filter chips with the active one in primary, framework tabs, Card surfaces for key facts and the activity section. Operations Command Center: framework buttons (secondary / primary), Card panels, 57 lucide icons, KPI values at the framework 24 px step. No console errors besides connection errors while the servers started. |

## After M4 (dashboards)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` | Pass |
| `vitest run` | Pass, 29 files, **321 tests** (4 new in `ui/charts.test.tsx`: trend series/colours/accessible name, donut slices and colours without chart legend, legend total/share/link navigation, empty state) |
| `vite build` | Pass; entry chunk 862.8 kB; ECharts in a lazy 638 kB `charts-vendor` chunk |
| Browser (same setup as M2) | Operations Command Center: 5 donuts drawn by ECharts with the hub legend (total, shares, links), the opened/closed trend drawn by ECharts with whole-number axis, hub bar/part/column charts unchanged, framework Refresh / Client map / Action list buttons. Operational dashboard and My dashboard: framework buttons, no error states. No console errors. |

## After M5 (clients, tickets and related modules)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` | Pass |
| `vitest run` | Pass, 29 files, 321 tests |
| `vite build` | Pass; no chunk-size warning |
| Browser (same setup as M2) | New-client form: framework fields, *Upload logo…*, Cancel (secondary) and Save client (primary). Notes: desktop hides the back buttons and keeps the add buttons' padding; at 375 px the *‹ Notebooks* / *‹ Pages* back buttons show. Ticket CS-1001: header buttons and the Attachments tab's *Upload files* are framework Buttons; no error states. |

## After M6 (commercial modules, quality, Reporting Center)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` | Pass |
| `vitest run` | Pass, 29 files, 321 tests |
| `vite build` | Pass; no chunk-size warning |
| Browser (same setup as M2) | Projects & contracts: *Export CSV* / *+ New contract*; contract CT-1002: framework *More*, table toolbars, *Recalculate*, *Upload files*; Products: *+ New product*; report builder: framework buttons throughout, *Show preview* visible at 1024 px and hidden at 1440 px, *Remove* in the destructive colour (#b00020). No error states, no console errors. |

## After M7 (organization, administration, sign-in, shared kit)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` | Pass |
| `vitest run` | Pass, 29 files, 321 tests (`ui/LoadBoundary.test.ts` moved to jsdom: LoadBoundary now uses the framework Button, whose barrel loads Leaflet) |
| `vite build` | Pass; entry chunk 863 kB, no size warning |
| Browser (same setup as M2) | Users, Rights, Teams, Notifications, Configuration: no legacy button left, no error state; Rights *Grid* / *List*: pressing List sets it pressed and primary, Grid secondary; sign-in page (outside the shell): framework primary *Open the hub*, framework logo. No console errors. |

## Theme and Client Map (24 Nov 2026)

| Check | Result |
|---|---|
| `tsc -p tsconfig.json --noEmit` | Pass |
| `vitest run` | Pass, 30 files, **324 tests** (3 new in `ui/worldAtlas.test.ts`) |
| `vite build` | Pass; entry 868 kB; MapLibre lazy chunk 1.1 MB (warning, KNOWN_ISSUES #28) |
| `dotnet build src/TioHub.Api` | Pass, 0 errors |
| Browser, dark (default) | Command Center, clients, tickets, users, rights, report builder, notifications, notes, access review: no light surfaces and no dark-on-dark text left (scripted scan per page) |
| Browser, Client Map | `/env.js` served (text/javascript, no-store, configured tiles); full-bleed MapLibre map; clustered client bubble coloured by worst status; country list selection flies to and outlines the country; client marker opens the popup with figures and *Open client*; light and dark switch live with the right tiles |

Not run: Playwright e2e, .NET full SQL suite, framework `pnpm verify`, ESLint, Steiger and knip, screenshot comparison with the VITIP.ONE reference app, dark/light and responsive checks beyond the screens above.

## Release 2.72.0 checks (25 Nov 2026)

| Check | Result |
|---|---|
| .NET full SQL suite (isolated QA LocalDB) | 813/814 on `33c7458`; the one failure was the A127 migration missing from `Stage1IntegrityTests` (pre-existing on main), fixed in `5168ab7`, rerun 3/3 |
| Playwright, first run on the new shell | 101 passed, 117 failed, 3 did not run (1.2 h): old shell selectors, the required-field asterisk inside the label text, and hub features the shell change had dropped |
| Playwright, after the fixes | Full run: **215 passed, 6 failed** (20.6 min); the 6 fixed (spec timing and waits) and passing in targeted reruns of their files (config-navigation, frame-smoke, granular-rights, gui-fixes, reporting-builder, journeys) |
| `vitest run` | Pass, 30 files, **326 tests** (2 new for `currentSection`) |
| `tsc -b --noEmit` | Pass |
| `vite build` | Pass; entry **660 kB** (React in its own 219 kB chunk); Leaflet no longer on pages without a map |
| Cold load `/clients` (UX-003 lab profile) | 1.67 MB of script (1.2 MB budget before the migration; now 1.75 MB, KNOWN_ISSUES #31) |

Fixed in the app because of the run (KNOWN_ISSUES #35, #37): required asterisk by CSS; A72 notifications pop-up and "+ New" quick create as footer cells; skip link; phone section line; Configuration tree in the rail; home link on access-denied pages; the server's no-access explanation on the session screen; Notes full-bleed with one `main`; Escape in a dialog with an open searchable list; toolbar panels clear of the footer; pop-ups no longer clipped by panels; focus returned after search and What's new.
Stale specs from earlier releases updated as well: A119 (client status comments), A123 (Tickets dashboard right), A124 (payment milestones), A127 (System Administrator holds all rights).

