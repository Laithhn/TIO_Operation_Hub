# Test results

**2.75.0 package (28 December 2026):** `release/TioHub-2.75.0.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `723d29204f0361303e3ba3898affca870be8645f` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,425,362 bytes, 6,701 files, SHA-256 `72017b0c187b9283244a6d84bc8a631eda34e69605b2f50f95a3dfdf0c9734c9`; the package carries `database/01-schema.sql` (unchanged since 2.73.0). Build tests: .NET 875/875 (SQL-backed, `(localdb)\TioHubQALocalDB`, approved override SQL tests included), front end 364/364. A140: vendors added from the dropdown, fixed inventory currencies (`AC130_Inventory`, `currencies.test.ts`, `selectFilter.test.ts`, `searchable-dropdowns.spec.ts`). Playwright before the release commit, seven affected spec files only (83 tests): 80 passed at first; the other 3 passed when re-run, two after corrections to the specs and one (Command Center) unchanged. Not run: the other Playwright specs, and the package on the production server.

**2.74.9 package (28 December 2026):** `release/TioHub-2.74.9.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `1563b46a063d0f7fe6697b63adfcfaad711bae12` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,415,071 bytes, 6,694 files, SHA-256 `b16faf00c19e754c01b41c7d2a2ac30ad74aaa12f4461886eb175820ae4be091`; the package carries `database/01-schema.sql` (unchanged since 2.73.0). Build tests: .NET 874/874 (SQL-backed, `(localdb)\TioHubQALocalDB`, approved override SQL tests included), front end 360/360. A139: sign-in relayed through the hub (`KeycloakRelayTests`); the production Keycloak sign-in page loaded through a local hub in a browser that does not trust its certificate, and the owner signed in there with a real account (token accepted; that test database holds no role for the account). Not run: Playwright and the relay behind IIS on the production server.

**2.74.8 package (10 December 2026):** `release/TioHub-2.74.8.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `06ab025d9b280a73f0a8e0be718b5d6aa023aecc` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,406,115 bytes, 6,693 files, SHA-256 `da390f58930b421e23b1e30e7819ba18bed750b8aab41d8b740d39a90e092fc7`; the package carries `database/01-schema.sql` (unchanged since 2.73.0). Build tests: .NET 854/854 (SQL-backed, `(localdb)\TioHubQALocalDB`, approved override SQL tests included), front end 360/360. A138: Archived records only under Clients, offered for a readable and restorable record type, *All* lists readable types (`ArchiveAuthorizationTests`, `MenuRightsTests`, `session.test.ts`); Rights grid label *Enter administration*. Not run: Playwright and a browser check with a restricted user. Contains 2.74.7.

**2.74.7 package (8 December 2026):** `release/TioHub-2.74.7.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `2b7563733b4b35b361b1ed64ccc82e534b33640e` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,403,178 bytes, 6,692 files, SHA-256 `fff9acb9f4424b505fc21e40a54b325e4e66435064e4d985b1c895c46ccba9a8`; the package carries `database/01-schema.sql` (unchanged since 2.73.0). Build tests: .NET 850/850 (SQL-backed, `(localdb)\TioHubQALocalDB`, approved override SQL tests included), front end 359/359. A137: the menu lists only pages the route guard opens (`MenuRightsTests`, `session.test.ts`). Not run: Playwright and a browser check of the menu with a restricted user. Contains 2.74.6. Superseded by 2.74.8, which contains it.

**2.74.6 package (8 December 2026):** `release/TioHub-2.74.6.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `777e55d77e236e181cc05992b0cca12de43b0abd` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,399,497 bytes, 6,692 files, SHA-256 `b0fdd5eefdbbfa57b51ebec79f9cc540f632ca19d27d58c0e4befd570316d0cb`; the package carries `database/01-schema.sql` (unchanged since 2.73.0). Build tests: .NET 840/840 (SQL-backed, `(localdb)\TioHubQALocalDB`), front end 357/357. A136 follow-up: other beneficiary departments from a dropdown of the Department list; type check clean; checked by hand on the edit form in the browser (dropdown lists the configured departments, the main beneficiary department left out). Not run: Playwright (no inventory spec). Contains 2.74.5. Superseded by 2.74.7, which contains it.

**2.74.5 package (8 December 2026):** `release/TioHub-2.74.5.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `93a06dc0e610e4e713465e38f8ff76ac01ae6e47` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,398,159 bytes, 6,691 files, SHA-256 `5ae5d977b4d43d1863679e67c5a57783402453a76521f494802d08742bb1caa5`; the package carries `database/01-schema.sql` (unchanged since 2.73.0). Build tests: .NET 840/840 (SQL-backed, `(localdb)\TioHubQALocalDB`), front end 357/357. A136 calmer inventory screens (presentation only): type check and production build clean; checked by hand in the browser on a scratch database (overview, list, item page, new and edit form with save, renewals). Not run: Playwright (no inventory spec yet); `npm run lint` does not start anywhere in the repository (no `eslint.config.*`). Contains 2.74.4. Superseded by 2.74.6, which contains it.

**2.74.4 package (8 December 2026):** `release/TioHub-2.74.4.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `7ffedd690a9da024da68e1118cabb68f41be3a4d` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,389,183 bytes, SHA-256 `482ebf6bb4d957aba40a38022d2f08fa0713815dfec32a80c805e3f5511cce66`. Build tests: .NET 840/840 (SQL-backed, `(localdb)\TioHubQALocalDB`), front end 357/357. A135: role delete clears retired `iam.AppRolePermission` rows (`AllRightsRoleTests`), and in Keycloak mode accounts last signed in another way are editable (`KeycloakSignInTests`). Superseded by 2.74.5, which contains it.

**2.74.3 package (7 December 2026):** `release/TioHub-2.74.3.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `a5fd4d14dff057b3ddcb2231c0e46cf26c425cee` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,385,913 bytes, SHA-256 `962ad260fadc3e5db693a8a5c87197efba4ca3bd1a1fba14b90274e78a344883`. Build tests: .NET 838/838 on `(localdb)\TioHubQALocalDB` (new: the shipped settings name the production Keycloak and pass production validation), front end 357/357. A134 checked by starting the API in the Production environment with only the shipped `appsettings.json` (plus a local connection string): `/env.js` reported `AUTH_MODE` keycloak, realm `https://172.30.16.61/realms/ViTIP`, client `tio-hub`; `/api/v1/auth/config` reported mode Keycloak. Packaged `appsettings.json` has `Auth:Mode=Keycloak`; no `appsettings.Production.json` in the package. Install/Upgrade scripts parse cleanly; they were not run on a server. No schema change. Live database not touched by the build.

**2.74.2 package (7 December 2026):** `release/TioHub-2.74.2.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `784a46fedff621f9eb0f25c2123ff339b3bbcc98` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,383,407 bytes, SHA-256 `de4606476a7cdf66a37096e754cde67d1e35d9eb8722769fe6b6e30f76b6a1b5`. Build tests: .NET 837/837 on `(localdb)\TioHubQALocalDB`, front end 357/357. A133 checked in a browser on a local Keycloak-mode hub: owner sign-in at `/login/owner`, account menu *Log out* lands on `/login/owner?signedOut=1` and `GET /api/v1/me` then answers 401 (before the fix production kept answering 200). Production on 2.74.1 checked the same day: Keycloak sign-in of a real domain account through realm `ViTIP` at `https://172.30.16.61` with the certificate pin, mapped access, empty account prefix. API file version 2.74.2.0; packaged `appsettings.json` keeps `Auth:Mode=Forms`. No schema change. Live database not touched by the build.

**2.74.1 package (7 December 2026):** `release/TioHub-2.74.1.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `149f8024858de98653e45ee63102e36feb6cf678` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,378,319 bytes, SHA-256 `2f248f0dc523680b07bb68caaca02eeb76282948181fe30997b0721cb8fc6f8f`. Build tests: .NET 837/837 on `(localdb)\TioHubQALocalDB`, front end 356/356. A132 checked live against the production Keycloak `https://172.30.16.61/realms/ViTIP` from a local hub without `AllowUntrustedCertificate`: with the correct `CertificateThumbprint` the server fetched the realm keys (a forged token was refused for its signature); with a wrong or no fingerprint the keys could not be fetched. API file version 2.74.1.0; packaged `appsettings.json` keeps `Auth:Mode=Forms`. Playwright not run (server-side setting only). No schema change. Live database not touched.

**2.74.0 package (7 December 2026):** `release/TioHub-2.74.0.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `8e17530e9b568bf63da0b512ddb7f9b31718579f` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,376,137 bytes, 6,680 files, SHA-256 `92145a8fc32158dde067830fe5d29c6c38afad44cc57ca00bb90cd7879302c22`. Build tests: .NET 836/836 on `(localdb)\TioHubQALocalDB`, front end 356/356. Checked: API file version 2.74.0.0, packaged `appsettings.json` keeps `Auth:Mode=Forms` and startup migrations off, `silent-callback.html` and `docs/keycloak/tio-hub-client.json` included. Keycloak sign-in (A131) was tried live against the development Keycloak realm with a real domain account (redirect, PKCE sign-in, *No access* before mapping, full access after mapping, owner page at `/login/owner`, name and e-mail from the token). Playwright was not run (no spec covers Keycloak sign-in; Forms mode is unchanged and covered by the .NET suite). No schema change. Live database not touched.

**2.73.0 package (7 December 2026):** `release/TioHub-2.73.0.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `f97b1b011c5555de2f06071617b3112614b89910` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 24,212,333 bytes, 6,671 files, SHA-256 `ead5f2dd49c2f420bc484701f158420464626c7996e0042f179d7956e9735d6c`. Build tests: .NET 825/825 on `(localdb)\TioHubQALocalDB`, front end 354/354. Real-API Playwright (Edge, same instance): 213/221 in the full run; 3 failures were tests expecting the pre-A130 navigation (six configuration categories, ten sections) and pass after updating `config-navigation.spec.ts` and `gui-fixes.spec.ts` (11/11, commit 5d3aa4c); `client-map` (2) and `journeys` (2) failures passed on re-run (flaky). Isolated Playwright configs were not run, and no Playwright spec covers the inventory pages yet; they were checked by hand in the browser (overview, lists, item detail, return, form, renewals, reports, import, settings). The schema script was run twice on an empty database. Live database not touched.

**2.72.2 package (1 December 2026):** `release/TioHub-2.72.2.zip` built with `build/Build-Release.ps1` (full tests) in a clean scratch worktree from source commit `a2b388dabbd5dc7d49eac5134fdc47532441efea` (BUILD-INFO: clean tree, SQL-backed release tests executed **True**). Size 23,908,403 bytes (22.80 MiB), 6,655 files, SHA-256 `644c96e5ac0124727d3eb0bf9867b48d05cb35cb3b2975f6d798d9cb856b4682`. Results: framework pin check passed; TypeScript and Vite production build passed; vitest 30 files / 326 tests passed; .NET 815/815 passed (isolated SQL database on `(localdb)\TioHubQALocalDB`, migrated and dropped). Before packaging, the working-copy .NET run passed 773 with 42 SQL tests skipped. Checked: the packaged API carries `Referrer-Policy: strict-origin-when-cross-origin` (A129) and the SPA reports 2.72.2; on a local run the Client Map loaded OpenStreetMap tiles. The original "Access blocked" tiles could not be reproduced from this machine (OpenStreetMap served tiles with or without a Referer), so the fix rests on OpenStreetMap's published policy. Playwright was not run (header-only change; no interface change). No database or production service was changed. Existing build warnings remain.

**2.72.1 package (26 November 2026):** `release/TioHub-2.72.1.zip` built successfully with `build/Build-Release.ps1 -SkipTests` from clean source commit `7ba1d2eb16df46ed634bbe2f8e656886c4e6bbf2`. Size 24,092,609 bytes (22.98 MiB), 6,653 files, SHA-256 `0b8c3bc8821b63a22c775a82b8f82d0de087167c4ac7673efb43be887a43507a`. Verified every ZIP entry against the published release folder, API file version `2.72.1.0`, source commit and clean-tree metadata, matching schema, required deployment files, compiled table-layout correction, disabled production startup migrations/development seeding, and exclusion of local settings, runtime data and development configuration. Database tests are explicitly marked **False** in BUILD-INFO; checks executed separately are listed below. No database or production service was changed. Claude's framework-branch table fix was already equivalent on main; remote proposal commit `3dbbda7` was cherry-picked as documentation only. Changes are committed locally on main and have not been pushed. Next action: distribute the ZIP with its checksum and follow the existing deployment/backup procedure; older installations still need the cumulative A127 schema/role upgrade reviewed by the DBA. Existing framework limitations and compiler/build warnings remain. No rights, configuration lists, settings or seed data were added because this patch packages existing behavior and corrects the release tool's runtime selection.

Files changed for 2.72.1 preparation: `Directory.Build.props`; `build/Build-Release.ps1`; `src/web/package.json`; `src/web/package-lock.json`; `src/web/src/whatsNew.ts`; `tests/e2e/audit-remediation-isolated.spec.ts`; `tests/e2e/dashboard-menu-isolated.spec.ts`; `docs/AUTHENTICATION-MODERNIZATION-PLAN.md`; `docs/DECISIONS.md`; `docs/RELEASE-NOTES-2.72.1.md`; `docs/TEST-RESULTS.md`.

2.72.1 build correction: the first package attempt stopped before building because `.tools/node` held Node 22 and hid the supported Node 24.22.1 on PATH. `Build-Release.ps1` now prefers the bundled copy only when it meets the existing 24.15 minimum; the final package build validates that fallback without changing installed tools.

Recorded on 16 October 2026 on a Windows 11 developer machine (SQL Server LocalDB 15.0, .NET SDK 10.0.401, Node 22.23.3, Microsoft Edge).
Re-run with the commands in the README; results below are from actual runs, not expectations.

**2.72.1 validation (26 November 2026, Windows):** packages Claude's A128 table-layout correction already on `main` and the documentation-only authentication modernization proposal from remote commit `3dbbda7` (not implemented). Node 24.22.1, .NET SDK 10.0.401. Framework pin check, `tsc -b` and Vite production build passed; entry chunk 659.83 kB, existing lazy MapLibre chunk warning (1,102.08 kB). All **326 frontend unit tests**, **147 selected database-free .NET tests**, and **25 intercepted-HTTP Playwright tests** passed. The .NET selection covers guards, time zones, CSV, freshness, infrastructure totals, map tiles, passwords, permission metadata, deployment SQL generation/inspection, Jira rules and directory-group encoding; it never connects to a database. The first .NET build overlapped the frontend asset rebuild and failed on removed asset filenames; rerunning after the frontend finished passed. The first browser run passed 23/25; two stale tests were updated for A128's server-provided menu and collapsed phone footer, then the complete intercepted suite passed (41.9 s). **Owner explicitly requested building without database tests:** full SQL-backed .NET tests and real-API Playwright were not run, no database migrations or cleanup were executed, and the local QA instance remained stopped. The package uses `build/Build-Release.ps1 -SkipTests`, with frontend and selected database-free checks executed separately as recorded here. Existing Sass/Vite and .NET analyzer warnings remain; the framework migration limits in `docs/framework-migration/KNOWN_ISSUES.md` still apply. No new schema, rights, configuration or seeds compared with 2.72.0. Package provenance is in its `BUILD-INFO.txt` and companion `.sha256`; this validation does not represent a production deployment.

**2.72.0 package (25 November 2026, VITIP.ONE interface A128 and built-in System Administrator role A127, Windows):** `release/TioHub-2.72.0.zip` was built from commit `d876772` in a clean worktree with no uncommitted changes (BUILD-INFO), SQL-backed tests run, SHA-256 `63b18834069719b414008cdaa6df9f45bc643243492380c061cccec258f647b3` (23 MB, 6,652 files: the framework's icons and map assets are many small lazy files). Node 24.22.1. Front end: `tsc -b` and `vite build` clean except the size warning for the lazy MapLibre chunk (1.1 MB, map pages only); entry chunk **660 kB** (budget 902 kB); **326 front-end unit tests passed**. `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **814 passed, 0 failed, 0 skipped** in 25 min. Playwright (Edge, real API, its own LocalDB database): the first run on the new interface had 117 of 221 failing (old shell selectors, the required-field asterisk in the label text, and hub features the shell change had dropped); after the fixes in `d876772` the full run had **215 passed, 6 failed**, and the 6 (spec waits and timing) were fixed and passed in reruns of their files. E2E databases dropped afterwards. Cold load of `/clients` in the UX-003 lab profile: 1.67 MB of script (was at most 1.2 MB before the framework; KNOWN_ISSUES #31). Schema change: migration `SystemAdministratorRole` (A127) in `database/01-schema.sql`; the interface migration adds none. Building needs Node 24.15 or later.

**2.71.0 package (20 November 2026, Tickets dashboard A123, payment milestone template A124, TioAdmin owner account A125, vault references removed A126, Windows):** `release/TioHub-2.71.0.zip` was built from commit `02d393c` in a clean worktree with no uncommitted changes (BUILD-INFO), SQL-backed tests run, SHA-256 `40d7e452697946e4631382e2f45162fe85179dad76912f0b6924c4862f08d5fa` (18.6 MB, 1,247 files). Front end: `tsc -b` and `vite build` clean except the size warning (entry chunk **903.17 kB, over the 902 kB budget** by 1.2 kB); **296 front-end unit tests passed**. `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **813 passed, 0 failed, 0 skipped** in 26 min. Playwright was not run for this package. Schema change: migrations `TicketDashboard` and `PaymentMilestoneTemplate` appended to `database/01-schema.sql`.

**2.70.0 package (19 November 2026, notifications as one flat list A121, Windows):** `release/TioHub-2.70.0.zip` was built from commit `63c01c8` in the main checkout with no uncommitted changes (BUILD-INFO), SQL-backed tests run, SHA-256 `70233ee843f30caa92aa192f882072f9f0807c681999d50ac5ddd035e7fa4287` (18.5 MB, 1,238 files). Front end: `tsc -b` and `vite build` clean (entry chunk 901.29 kB, budget 902 kB); **293 front-end unit tests passed** (`notificationModel.test.ts` rewritten for the flat list). `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **804 passed, 0 failed, 0 skipped** in 24 min (AC49 now checks the payment amount in the notice description). Playwright before packaging, on commit `db50dfb`'s code: `notifications-redesign.spec.ts` and the notifications journey against the real API on port 5196, **9 passed** (new: flat order and severity icons, row click, arrow keys, list-only scrolling with fixed footer); `audit-remediation-isolated.spec.ts` (all requests intercepted) **10 passed** at 360, 390, 768 and 1440 px. The rest of the Playwright suite was not run. No migration: `database/01-schema.sql` is byte-identical to 2.69.0.

**2.69.0 package (19 November 2026, no built-in roles A120 and dashboard menu A122, Windows):** `release/TioHub-2.69.0.zip` was built from commit `34a27f3` in a clean worktree (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `c6a4aef95948bc85afde38db9e203885ab5b66f01a1f38bb366ef6470d6ab73d` (18.5 MB, 1,237 files). Front end: `tsc -b` and `vite build` clean (entry chunk 901.29 kB, budget 902 kB); **293 front-end unit tests passed**. `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **804 passed, 0 failed, 0 skipped** (new: `AllRightsRoleTests` and `AllRightsRoleUpgradeTests`, the upgrade with, without and with an inactive ITD Manager). Isolated Playwright specs (built SPA, mocked API): `rights-gui-isolated` and `access-control-isolated` 14 passed on 86864a8; the new `dashboard-menu-isolated` passed on 92d5738 (menu order My dashboard, Client 360, Operational, Financial; no Management, Notifications or Payments entry). **Schema change:** migration `AllRightsRoles` changes role data once; run `01-schema.sql` before deploying. **Not run:** the real-API Playwright journeys in `tests/e2e`, the schema script on a restored copy of the live database, and the app against a real database in a browser.

**2.68.0 package (19 November 2026, clearer Users and Roles icons, Windows):** `release/TioHub-2.68.0.zip` was built from commit `9b9c2d2` in a clean worktree (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `ef826beb86de5d40d2215bb40feb50dbc45b4ae73a9be9769586fbeac82650df` (17.6 MB, 1,235 files). Front end: `tsc -b` and `vite build` clean (entry chunk 901.17 kB, budget 902 kB); **293 front-end unit tests passed**. `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **796 passed, 0 failed, 0 skipped**. No migration; the schema script is unchanged from 2.67.0. The chosen glyphs were checked in a rendered preview of the icon set. **Not run:** the Playwright journeys in `tests/e2e` and a check of the menu in the running app. The uncommitted roles work (all-rights roles) is not in this package.

**2.67.0 package (18 November 2026, free-text client status comments A119, Windows):** `release/TioHub-2.67.0.zip` was built from commit `985bbbe` in a clean worktree (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `39984f11c92873cecac05e0447f7999944da9663dfc931b3eead1a241de78727` (17.6 MB, 1,234 files). Front end: `tsc -b` and `vite build` clean (entry chunk 901.16 kB, budget 902 kB); **293 front-end unit tests passed**. `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **796 passed, 0 failed, 0 skipped** (changed: the status test records a 5,000+ character multi-line comment and reads it back unchanged; the readiness test lists migration `ClientStatusFreeText`). **Schema change:** `ClientStatusReport.Summary` widens to `nvarchar(max)`; run `01-schema.sql` before deploying. **Not run:** the Playwright journeys in `tests/e2e`, a browser check of the status dialog, and the schema script on a restored UAT copy.

**2.66.0 package (16 November 2026, searchable dropdowns A118 and commitment editing A117, Windows):** `release/TioHub-2.66.0.zip` was built from commit `7217298` in a clean worktree (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `862b0b47313014d33bf4a255b237bf0d34743a7b7b831d921060864f9549d9bf` (18.4 MB, 1,234 files). Front end: `tsc -b` and `vite build` clean (entry chunk 901.16 kB, budget 902 kB; the searchable list is its own 5 kB chunk); **293 front-end unit tests passed**. `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **796 passed, 0 failed, 0 skipped**. **Playwright, real API, all 29 non-isolated spec files** on isolated LocalDB databases (Edge): **all 219 tests passed** (114 on 23940c0 with the A118 build, 108 on 7217298; the three dropdown tests ran in both); one test (`stage3-configuration` versions export) failed once because Edge closed while opening its context and passed on re-run with its whole file (7/7). Isolated specs: **24 passed**. Browser check of the dropdowns (filters, the commitment Edit dialog, the header user switch, the grouped 252-option Right list) on the QA preview database. **Not run:** the schema script on a restored UAT copy (unchanged since 2.65.0; no new migration).

**2.65.0 package (13 November 2026, Payments dashboard A115 and Operational default view A116, Windows):** `release/TioHub-2.65.0.zip` was built from commit `8818e53` in a clean worktree (BUILD-INFO: no uncommitted changes, SQL-backed tests run; `9794f31` on main adds only `.claude/launch.json`, which is not packaged), SHA-256 `a931a790c21beb0d0b881709b44c6c34df2f867ec77a38ff5667c47217956b6e` (18.4 MB, 1,230 files). Front end: `tsc -b` and `vite build` clean (entry chunk 901.00 kB, budget 902 kB); **289 front-end unit tests passed**. `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **795 passed, 0 failed, 0 skipped** (new: Payments dashboard rules, endpoint, filters, Excel export and right tests; the readiness test lists the new migration). Browser check of the Payments dashboard (totals, currency filter, Excel export) against a throwaway QA database with fictional payment terms; the Operational dashboard change was checked in the browser by its own session. **Not run:** the Playwright journeys in `tests/e2e`; the schema script has not been applied to a restored UAT copy.

**2.64.0 package (13 November 2026, external commitments and dependencies A114, Windows):** `release/TioHub-2.64.0.zip` was built from commit `1a9433e` in a clean worktree (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `124ed9dac77b7291ebe045cddb9f3450e0fb3c698132fe5b62fe11e1392953e1`. Front end: `tsc -b` and `vite build` clean (entry chunk 900.86 kB, budget 902 kB); **287 front-end unit tests passed**. `dotnet test tests/TioHub.Tests -c Release` on `(localdb)\TioHubQALocalDB`: **792 passed, 0 failed, 0 skipped** (new: `CommitmentDependencyTests`, `DependencyForecastTests`; changed: the readiness test lists the new migration, and an overdue commitment notice now shows the 200-character title). Browser check of the list, detail, form and External reliability pages against a throwaway QA database (deleted afterwards). **Not run:** the Playwright journeys in `tests/e2e`; the schema script has not been applied to a restored UAT copy.

**2.61.0 package (12 November 2026, record integrity A111, Linux container — not the Windows build machine):** `release/TioHub-2.61.0.zip` was assembled from commit `252de23` on a clean checkout, SHA-256 `906e4d0cd0516a2df16d4959e42fbbb14bdefe7f8420f9825109e2f3b52413ec` (18.0 MB, 1,222 files). `build/Build-Release.ps1` could not run here (Windows paths, .NET SDK 10.0.401 pinned in `global.json`); its steps were reproduced by hand with .NET SDK 10.0.115 and Node 22: migration check against `database/01-schema.sql` (52 migrations, none missing), rights manifest (249 rights, 374 operations, no source change), `npm ci` and front-end build, 268 front-end unit tests, `dotnet publish -c Release -r win-x64 --self-contained false`, then database scripts, docs, deployment scripts and release notes. The SQL-backed tests were run on the same code before the version change (below), not inside this build, and BUILD-INFO says so. **The package was not installed or started on Windows/IIS, and the browser journeys were not run. Rebuild it with the script on the Windows machine, and run the journeys there, before production use.** No database change in this release.

**2.61.0 (12 November 2026, record integrity A111, after the independent audit of 2.60.0) — verified on a Linux container, not the usual Windows machine** (Ubuntu 24.04, .NET SDK 10.0.115, SQL Server 2022 in a throwaway local container through `TIOHUB_TEST_SQL`/`TIOHUB_TEST_SQL_AUTH`, Node 22, Chromium). Re-run on Windows with LocalDB and Edge before a release.

- Front end: `tsc -b` and `vite build` clean (entry chunk 900.63 kB, budget 902 kB); **268 front-end unit tests passed**.
- `dotnet test tests/TioHub.Tests` (full run, 760 tests): **717 passed, 38 skipped, 5 failed**. The five failures are the environment ones already recorded for this container on 2.59.0 and reproduced on unmodified 2.60.0: `OrganizationMigrationTests`, `SchemaReadinessTests` and `GranularAuthorizationUpgradeTests` (Windows authentication, SSPI), `AC62_ReportingCenter` and `AC46_Attachments` (files on disk). `AC60_OperationsCommandCenter`, which failed once on unmodified 2.60.0 in this container, passed in this run and looks time-dependent.
- New: `RecordIntegrityTests.cs` (`A111_RecordIntegrity`, 5 tests) — priority change keeps a reached SLA result; contract change, cancellation and back-dated response on a ticket with a result need coordination; finished tickets and commitments are not edited and a passed deadline needs coordination; delete-with-everything needs the reviewed count and never removes SLA evidence; change history and export log follow the data scope.
- Changed to the new rules: `Stage2PenaltyTests` (a breached response keeps its target on a priority change; test renamed), `AC61_ContractualSla` (a contract is deleted while its ticket has no result yet), and every successful delete-with-everything call in `AcceptanceTests`, `Stage1IntegrityTests`, `OrganizationHierarchyTests`, `SlaAcceptanceTests`, `ScopedExceptionSqlIntegrationTests` (new helper `Api.DeleteAll`, which sends the previewed count). Permission refusals in those tests are unchanged: rights are checked before the count.
- Independent audit suite (`tio-development-audit-2.60.0/automated-tests`, Chromium, real API): **56 of 63 passed**; before the change 46. The 7 that still fail assert fixes that were not part of this change: duplicate submissions, past due dates, uniqueness, ownership inside a scope, escalation target dates, body enum errors, and the page shown for an unknown address.
- **Not run:** the browser journeys in `tests/e2e` (they need the Microsoft Edge channel and Windows authentication to SQL Server). `journeys.spec.ts` uses *Delete everything* and *Record first response* through the changed dialogs and endpoints and must be run on Windows before a release.
- No schema change, no migration, no new right, setting or seed data. `docs/openapi-v1.json` regenerated (374 operations; the committed copy still had 373 and lacked the 2.60.0 client-dashboard operations).

**2.60.0 package (10 November 2026, Client dashboard A109 and owner requests A110, Windows):** `release/TioHub-2.60.0.zip` was built from commit `00e0fe3` on a clean checkout (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `33160d42401e8ea6e7586e5262e2a358269875f4f18ac77e5a96ccf8c42d715a`. In that build, on the isolated QA instance with LocalDB: **755 backend tests and 268 front-end unit tests passed**. Browser tests on the same instance (Edge, isolated database): `release-2-60.spec.ts` (What's new, client Tickets tab, contract register columns, payment status, server GPU; 4 tests), `release-2-59.spec.ts` (the four dashboards, client status recorded, old Project address redirects) and the GUI-13 entry-chunk budget (900.63 of 902 kB) passed. The full browser suite was not re-run. A first package build of `3d7fce4` stopped before testing because the schema script had been truncated to the last migration; restored in `00e0fe3`, and the build's migration check now passes. **Database change:** run `database-schema.sql` before deploying (migrations `ClientDashboard` and `ServerGpuContractText`; the latter drops the 2.59.0 project status table).

**2.59.0 package (10 November 2026, audience dashboards A108, Windows):** `release/TioHub-2.59.0.zip` was built from commit `6044008` on a clean checkout (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `90b32f70f93d4879c619b4f709666a8bf0ca4302805861aeb3ae2cf91ab50a01`. In that build, on the isolated QA instance with LocalDB: **750 backend tests and 268 front-end unit tests passed**, including the Windows-authentication tests the Linux run below could not execute. Earlier package builds of this release failed on three test problems, all fixed before this build: `SchemaReadinessTests` did not list the `AudienceDashboards` migration; the Management trend's current-month backlog could differ from the backlog figure (the current month now uses the live backlog, alongside the undated-ticket fix below); and the new AC108 step set a ticket to Closed without its status code, which broke `AC11_DashboardInsights` counts in the shared test database. Browser (Playwright) tests were not re-run on Windows for this package. **Database change:** run `database\01-schema.sql` before deploying.

**2.59.0 (10 November 2026, audience dashboards, A108) — merged onto 2.58.1 and verified on a Linux build container, not the usual Windows machine** (Ubuntu 24.04, .NET SDK 10.0.114, SQL Server 2022 in a throwaway local container through `TIOHUB_TEST_SQL`/`TIOHUB_TEST_SQL_AUTH`, Node 22, Chromium instead of Microsoft Edge). Re-run on Windows with LocalDB and Edge before production use. No shared or production database was touched.

- Front end: `tsc -b` and `vite build` clean; **268 front-end unit tests passed** (the page-rights test covers the new `/dashboards` route: open with every right, closed with none).
- `dotnet test tests/TioHub.Tests` (full run, 750 tests): **706 passed, 38 skipped, 6 failed**. Five failures are environment, not code: `OrganizationMigrationTests`, `SchemaReadinessTests` and `GranularAuthorizationUpgradeTests` open their own Windows-authentication connection (SSPI) to SQL Server, which a Linux container cannot give; `AC62_ReportingCenter` and `AC46_Attachments` (files on disk) fail the same way on 2.58.1 and earlier here. The sixth was mine: with the full database the latest backlog trend point could differ from the backlog figure by 2, because closed tickets with no recorded closing time were counted. Fixed (such tickets are left out of the history, and the page says so) and covered by a deterministic case in `AC108_AudienceDashboards`; the new tests (`AudienceDashboardRules` 6, `AC108_AudienceDashboards` 3) pass, and the new case fails on the old rule. The full suite was not repeated after this one fix.
- Browser journeys (Chromium, 212 tests, before the final routing change): **205 passed, 7 failed**. Re-run alone, two passed (a front-end rebuild during the run), one was the entry-chunk budget (see below), and four fail on unmodified 2.58.1 in the same container: `granular-rights` (security-token error), `config-navigation` search (timing race: 2 of 10 runs fail on 2.58.1 too), and two journeys (*a project holds its contracts*, *time zones are picked from a list*). The new `release-2-59.spec.ts` passes. After the last change (the four dashboards routed inside one lazy page) I re-ran only `release-2-59`, `frame-smoke` and the budget test (all passed), not the whole suite.
- **Entry-chunk budget raised from 900 kB to 902 kB (owner decision).** The menu group, route and four new rights add about 750 bytes; 2.58.1 had 241 bytes spare. The dashboards' pages stay lazy. Changed in `gui-fixes.spec.ts`, `vite.config.ts` and `GUI-FIXES-2026-10-27.md`.
- Schema: `01-schema.sql` is 2.58.1's script byte for byte plus the appended `AudienceDashboards` block (72 lines added, none removed); every migration is in it. OpenAPI document regenerated (373 operations; none removed).

**2.58.1 package (9 November 2026, Jira details above the tabs, A106):** `release/TioHub-2.58.1.zip` was built from commit `600f6c4` on a clean checkout (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `5d43a96724acb02645f51444be998d022874a9a38598617d40a5377610abe6d6`. In that build, on the isolated QA instance: 739 backend tests and 264 front-end unit tests passed. No database change: from 2.56.0 or later, deploy the application only.

**2.58.1 (9 November 2026, Jira details above the tabs, A106):** in a scratch copy holding only this change: front-end build and 264 front-end unit tests passed, and the six browser specs that cover the ticket page passed (58 tests: `jira-integration`, `ticket-redesign`, `release-2-54`, `release-2-55`, `usability-corrections`, `resource-permissions`). `jira-integration` now also checks that the section sits between the key facts and the tabs and is not in the details panel. Checked by eye at 1920 and 1366 px with an injected Jira source.

**2.58.0 package (6 November 2026, ticket page redesign A106):** `release/TioHub-2.58.0.zip` was built from commit `9771b39` on a clean checkout (BUILD-INFO: no uncommitted changes, SQL-backed tests run), SHA-256 `9645cd9f8f58d13a21633a9bf56649c37d99b3f1616ae3bcab7434ca5d60c89a`. In that build, on the isolated QA instance: 739 backend tests and 264 front-end unit tests passed. No database change: from 2.56.0 or 2.57.0, deploy the application only.

**2.58.0 (6 November 2026, ticket page redesign A106):** on the isolated QA instance, in a scratch copy of the tree holding only the release commit's files: type-check and front-end build passed, 266 front-end unit tests passed, and 205 of 208 real-API browser tests passed on the full run. Two failures were in tests written for this change (the SLA measurements selector, and the new spec reading the record version from the body instead of the ETag); both were corrected and passed on rerun. `client-logos.spec.ts` failed only in the full run, directly after the attachments test; it passes on its own and touches no changed file. The 13 intercepted access-control tests passed. The page was also checked by eye at 1920, 1440, 1366 and 1100 px; the Jira and contractual SLA sections with sample data injected in the browser, since the development data has none. No backend code changed; the backend suite runs in the package build below.

**2.57.0 package (6 November 2026):** `release/TioHub-2.57.0.zip` was built from commit `9a602ab` on a clean checkout, SHA-256 `a5586cdfe2136964feb7559fb67ad7be36df1c202e20aecc0e02e072ecf86a09`. On the isolated QA instance, in that build: 739 backend tests and 260 front-end unit tests passed. On the same checkout 207 of 208 real-API browser tests passed and the 13 intercepted ones passed. The one failure, `stage3-reporting.spec.ts:47`, was Edge closing while a new window opened about 16 minutes into the run, the same in both full runs of the day; the test passes on its own and after `stage3-configuration.spec.ts`. A first browser run on port 5197 was discarded, because another session started a test server on the same port during it.

**2.57.0 (6 November 2026, second usability review A105):** on the isolated QA instance, in a scratch copy of the tree: 739 backend tests and 260 front-end unit tests passed; all 208 real-API browser tests passed (the last full run had one browser crash in `stage3-reporting.spec.ts`, which passed when re-run) and the 13 intercepted access-control tests passed. The first full run found 6 failures: 4 tests still expected the old layout and were updated, and 2 were fixed in the code (the Action list group headings, and the row menu, which closed when the list re-rendered under it). Not yet packaged; no user has tried the changes.

**2.56.0 package (6 November 2026, server IP address, VLAN and notes A104):** `release/TioHub-2.56.0.zip` was built from commit `d977483` on a clean checkout, SHA-256 `7d4a0793ca9dfbb2d5d16fb6a4be375a3e869a53da766717ac6e1b0a651fe37a`. On the isolated QA instance, in that build: 738 backend tests and 255 front-end unit tests passed, then all 199 real-API browser tests passed on the same checkout. The Sewar load script was run separately on a restored copy (`TioHub_UAT_SEW_11051830`): report-only, apply, refusal without confirmation and a second run that added nothing.

**2.55.0 (5 November 2026, usability review A102):** on the isolated QA instance: 732 backend tests passed; 198 real-API browser tests with 190 passing on the last full run, and the 8 others passing after their corrections, rerun on their own; 13 intercepted browser tests and the front-end unit tests passed. User validation is not done: see USABILITY-VALIDATION-PLAN.md.

**2.55.0 package (6 November 2026):** `release/TioHub-2.55.0.zip` was built from commit `a7c61ad` on a clean checkout, SHA-256 `5af5265a529ba6462ed8dc6e4ef35f17e5197c5dece99bd582cc54b8b4e2a811`. On the isolated QA instance, the 732 backend tests ran in that build and passed. The whole real-API browser suite on the same commit: 197 of 198 passed. GUI-09 failed because it read the Clients row count while it still said Loading…; the test now waits for the count. After that change, GUI-09 passed 10 times in a row and the whole `gui-fixes` spec passed (22 tests). The change is to the test only, so the package is unaffected.

**Latest (2.48.0, 3 November 2026):** 660 backend, 74 frontend, 158 real-API browser and 7 intercepted browser tests passed. **After the rights screen update, 4 November:** 660 backend, 81 frontend, 158 real-API browser and 13 intercepted browser tests passed. See [RELEASE-VALIDATION-2.48.0.md](RELEASE-VALIDATION-2.48.0.md). The sections below record earlier releases.

## Automated .NET tests — `dotnet test tests/TioHub.Tests`

**77 passed, 0 failed** (about 20 s). Each test class gets a throwaway SQL Server database, migrated and seeded with the fictional data.

| Group | Tests | Covers |
|---|---|---|
| Unit — guards | 34 | Secret detection, approved links, Jira key + URL rules, IP/subnet and port validation, placeholder notation |
| Unit — time zones | 4 | IANA conversion, DST gap refused, DST overlap needs offset, Windows IDs refused |
| Unit — CSV | 6 | Formula-injection protection, header block (time, zone, filters, column definitions) |
| Unit — freshness | 4 | No policy, max age, next-review date, current |
| Unit — infrastructure totals | 1 | VM vs logical endpoint, vCPU vs physical cores, unknown ≠ zero, shared storage once |
| Structural | 3 | No credential fields; no outbound HTTP/Jira dependency; production refuses development sign-in |
| AC-01 Client hierarchy | 2 | Regional and direct clients, distinct Production per region, cross-client region refused, duplicate names refused, region archive gate, audited reassignment |
| AC-02 Onboarding | 2 | Unknown country + follow-up, contact channel, scope-limited visibility, neutral duplicate warning |
| AC-03 Installations & hosts | 1 | Two named instances, many-to-many hosting, foreign host refused, version only via evidence, matrix counts environments once, host link removal |
| AC-04 Resource quality | 1 | VM/physical/logical, units, unknowns, shared storage once, provenance and placeholder flags |
| AC-05 Dependencies | 1 | Context-scoped duplicates, NAT, unresolved without address, port validation, cross-client refused, no group expansion, documented impact |
| AC-06 Case lifecycle | 2 | Triage by lead, owner gate, waiting intervals without status/due change, outcome + evidence, engineer cannot waive, Manager exception, reopen/cancel history; internal scope |
| AC-07 Jira references | 1 | Instance + key identity, reuse reason, hidden cases counted only, unapproved host / credentials / mismatched key refused |
| AC-08 Commitments | 1 | Riyadh/Berlin conversion, DST gap, revision keeps original, future completion refused, late = Completed + late result, reopen/cancel events |
| AC-09 Assignments & handover | 1 | Deactivation queue without reassignment, sign-in refused, acknowledgment by receiver only, Manager exception with follow-up, prior owner kept |
| AC-10 Verification | 1 | Condition report ≠ inventory review, unrelated edit/view do not refresh, scoped review, missing-policy and stale gaps |
| AC-11 Dashboard reconciliation | 4 | Every measure = drilldown total for 3 different users at a fixed time; category counts = items; restricted rows excluded; strict overdue boundary; cancelled leaves open count; no deferred measures |
| AC-12 Access & export | 3 | Administrator without business role sees no client data; summary/technical/export/no-scope users; revoked access applies at once; no self-escalation |
| AC-13 History & conflict | 1 | 412 on stale save, 428 without version, archive gate + Manager exception, restore by scoped lead only, codes reserved, audit read-only |
| AC-14 Security & usability | 2 | Secrets refused and not echoed, safe errors, antiforgery required, unmapped accounts refused |
| AC-15 Restore drill | 1 | Backup → restore into an isolated DB → sign-in, scope, record and audit counts verified. **Backup + restore: 0.3 s** |
| AC-15 Performance smoke | 1 | 8 concurrent users, 800 reads, 80 saves, in-process: **p95 reads 95 ms (max 965 ms), p95 saves 181 ms** — targets 3 s / 2 s |

AC-16 (scope independence) is covered by the structural no-integration test and by every journey above working without any Next module.

## Browser end-to-end — `tests/e2e` (Playwright, Microsoft Edge)

**8 passed, 0 failed**, two consecutive runs (≈ 21 s each) against the real API + built UI + LocalDB.

| Test | Result |
|---|---|
| Shell: header/sidebar/title/table/pager/status bar; computed colours | Passed; screenshots saved |
| Keyboard: skip link first with visible focus, “/” opens search, Enter navigates, Escape closes | Passed |
| Tablet 820 px: sidebar becomes a drawer | Passed |
| Onboarding a client without regions + direct environment (errors beside fields, entries kept, Unknown country follow-up, coverage gap) | Passed |
| Case UI lifecycle: create, triage, start refused without owner (message shown), assign, start | Passed |
| Unsaved-change warning; stale save keeps the draft and offers Reload latest | Passed |
| Administrator without business role is redirected and sees no client data | Passed |
| Read-only stakeholder: no create/export controls; technical detail restricted | Passed |

## Defects found by the tests and fixed

1. Removing link rows (scopes, hosts, addresses, affected records) failed because the global no-cascade rule also blocked EF from deleting detached link rows → link relationships now use client-side cascade only (database stays NO ACTION). Regression assertion added (AC-03).
2. Duplicate-address warnings listed one endpoint twice when it held the address as internal and NAT → deduplicated per endpoint.
3. Ctrl+K is reserved by Edge → “/” added as a search shortcut; the button also opens search.
4. Lifecycle gate messages for fields not shown in a dialog (e.g. owner required on Start) were hidden → now listed in the dialog's error summary.

## Other checks

- `database/01-schema.sql` applied twice to an empty LocalDB database: both runs succeeded (53 tables, migration `InitialMvp` recorded).
- `dotnet ef migrations has-pending-model-changes`: no changes.
- TypeScript strict type check: no errors.

## Not yet verified (environment or decision blockers)

- Windows/IIS deployment and real AD sign-in (no target server available in this session).
- Performance at agreed pilot volume and concurrency (volume not yet decided).
- Restore drill on the production-like server with production-like volume (RTO evidence).
- Formal UAT by users who did not build the system (BRD Section 8).

## Update 19 Oct 2026 — dashboard charts and country map

- `dotnet test tests/TioHub.Tests`: **80 passed, 0 failed**. New `AC11_DashboardInsights` (3 tests): for the manager and a single-client engineer, status/priority/age breakdowns sum to the open-case tile, deadline buckets sum to open commitments, every linked bar equals its drilldown list total, map client counts equal the authorized client list (no out-of-scope client codes), administrator without business role gets 403.
- `tests/e2e`: **9 passed, 0 failed**. New journey: the map loads, clicking Saudi Arabia filters the dashboard (URL and Country filter), the table view toggles with `aria-pressed`. Screenshot: `test-results/visual-dashboard-map-1600.png`.
- Found and fixed while testing (later on 19 Oct, Portfolio demo data): the “Client countries” map frame wrapped past ±180° when a client is in Australia, hiding it → longitudes clamped, antimeridian-crossing bounds fall back to the world view. After adding the Portfolio profile: `dotnet test` 80 passed; e2e 9 passed (e2e pinned to the Fictional profile).
- Found and fixed while testing: country labels collided for neighbouring countries (now count badges, names only when isolated); trend end-labels overlapped when equal (now one combined label); charts unmounted during filter refetch, losing their view state (previous data now stays on screen); map buttons were hidden from assistive tech inside `role="img"` (now `role="group"`).

## Update 19 Oct 2026 — navigation and executive overview

- `dotnet test tests/TioHub.Tests`: **86 passed, 0 failed** (new `MapTileTests`, 6 cases: only https `{z}/{x}/{y}` templates reach `/me` and the CSP; `{s}` becomes a wildcard origin; empty = offline map).
- `tests/e2e`: **9 passed, 0 failed**. Updated journeys: no Environments tab and Clients stays active on environment pages (breadcrumb Clients › …); Cases and Commitments are separate sections; Executive overview — Open-cases KPI number equals its drilldown total, OpenStreetMap attribution shown, keyboard Enter on the Saudi Arabia badge filters the overview, Table view toggle, Action list page. OSM tile requests are answered by a local stub in tests (no external calls).
- Found and fixed while testing: map badges were announced only as their count (now a full aria-label); Enter on a focused badge did nothing (keyboard handler added); country ranking bars misaligned (fixed column width).

## Update 19 Oct 2026 — dependency security upgrade

- `npm audit` (incl. dev) in `src/web`: **0 vulnerabilities**. Was: 2 high in production (react-router 6.0.0–7.17.0, open-redirect/XSS advisories) plus dev-only vite 7.1.4 (dev-server `server.fs` bypasses), vitest 3.2.4 (`@vitest/mocker` path traversal, `tinypool` prototype pollution).
- Upgraded (exact pins, all published ≥ 2 weeks earlier): `react-router-dom` 7.8.2 → **7.18.4**, `vite` 7.1.4 → **7.3.6**, `vitest` 3.2.4 → **4.1.11** (no longer uses tinypool), `@vitejs/plugin-react` 5.0.2 → **5.2.0**. Vite stays on the 7.x line (7.3.7 was too new; 8.x not needed).
- npm 10.9.9 crashes (`Cannot read properties of null (reading 'edgesOut')`) resolving vitest 4's optional peer set; the lockfile was written once with `npm install --legacy-peer-deps`. Plain `npm install` and `npm ci` work against the updated lockfile.
- `npm run build`: OK. `dotnet test tests/TioHub.Tests`: **86 passed, 0 failed**. `tests/e2e`: **9 passed, 0 failed** (including the unsaved-edits/`useBlocker` journey).

## Update 19 Oct 2026 — contracts and SLAs

- `dotnet test tests/TioHub.Tests`: **87 passed, 0 failed**. New `AC20_ContractsAndSla`: secrets in the contract reference refused and not echoed; foreign-client environment, duplicate priority, resolution shorter than response and end-before-start refused; notice deadline and renewal state derived; stale save 412 with nothing saved; action-list `ContractRenewal` includes renewal-due and missing-end-date contracts but not drafts; every renewal bar equals its contract list total; on-site staffing total; out-of-scope engineer gets 404 / empty list; read-only cannot create or export; Active cannot be archived, Ended can and appears in archived records; CSV export has the renewal state and no compliance column.
- `tests/e2e`: **10 passed, 0 failed**. New journey: contract list under Clients with Renewal-due badge; new contract form keeps values on error (resolution shorter than response), saves, detail shows "End date unknown" and the recorded SLA row "Critical · 1 h · 4 h".
- `database/01-schema.sql` regenerated (adds schema `contracts`, 4 tables, sequence `ContractNumbers`); `has-pending-model-changes`: none. `openapi-v1.json` refreshed.

## Release 2.0.1 — 19 Oct 2026 (UAT finding fixed)

- Finding from the first UAT deployment of 2.0.0: an administrator could create or edit a **group mapping for a directory group they belong to**, and so give themselves a business role at the next sign-in (contradicts BRD Section 3 "nobody grants their own access"). Fixed: create, edit and rename are refused (422, field `groupName`) when the old or new group is one of the caller's own groups; another administrator must do it.
- New test `AC12_NoSelfGrantThroughGroups`: a group-mapped second administrator cannot map an own group (case-insensitive), cannot edit the mapping of their own group, cannot rename another mapping to their own group, can map a group they are not in, and still has no business role afterwards.
- `dotnet test tests/TioHub.Tests`: **88 passed, 0 failed**; `tests/e2e`: **10 passed, 0 failed**.

## Release 2.1.0 — 19 Oct 2026 (forms sign-in)

- `dotnet test tests/TioHub.Tests`: **96 passed, 0 failed**. New `FormsSignInTests` runs the API in Forms mode on an **empty database** (as a fresh installation): setup required and nothing reachable without a session; setup refuses a wrong code and weak password, accepts the code once (file deleted, second setup 409); the administrator creates a Manager and issues a temporary password (policy enforced, never for themselves); wrong password and unknown account give the same message; a temporary password allows only `/me` and password change; wrong current / unchanged new password refused; a password change ends the account's other sessions; sign-in without the antiforgery token refused; 3 failures lock the account even for the right password and are audited; an administrator reset clears the lock and ends sessions; sign-out ends the session; a deactivated account cannot sign in; no hash or password in the audit, user APIs or sign-in status. New `PasswordTests`: salted PBKDF2 hashes, refusal of wrong/missing/malformed/weakened hashes, policy cases, and a structural check that `UserCredential.PasswordHash` is the only password field and is excluded from automatic audit.
- `tests/e2e` (development sign-in): **10 passed, 0 failed**.
- Browser check of the published 2.1.0 build on a throwaway forms instance (empty database): setup page → first administrator → new Manager with a temporary password (list shows *Temporary*) → sign out → wrong password shows the generic message → temporary password → forced change → Executive overview as Manager. Found and fixed: deep links (`/clients`, `/login`) returned 401 before the sign-in page could load (the SPA shell is now anonymous; it holds no data — regression test added to `FormsSignInTests`); password fields' accessible names included their hint text (labels now name only the field).

## Release 2.2.0 — 19 Oct 2026 (UAT feedback: client and environment forms)

- `dotnet test tests/TioHub.Tests`: **97 passed, 0 failed**. Rewritten `AC02 Clients_need_a_listed_country_a_project_manager_and_an_opportunity_or_active_status` (no country / unlisted country / no project manager / Archived refused; statuses and >190 countries offered; country spelling normalized; old responsibility fields ignored and stored as TIO). New `AC01b_EnvironmentRules` (regional client refuses an environment without region; engineers optional without a gap reason; hosting On-prem/Cloud/Unknown, old values refused; a Critical environment without backup is still a coverage gap).
- `tests/e2e`: **11 passed, 0 failed**. Updated: client form (alias, status options, country list, project manager, no responsibility fields), environment form (hosting options, optional engineers), new journey "a client with regions cannot have an environment outside them".
- Migration `UatClientEnvironmentRules` maps existing data (Onboarding → Opportunity, Suspended → Active, hosting → Cloud/OnPrem/Unknown) and removes the old Hosting reference list.

## Release 2.3.0 — 20 Oct 2026 (two roles; Products section)

- `dotnet test tests/TioHub.Tests`: **96 passed, 0 failed**. Access tests rewritten for the two-role model (A22): `Two_roles_both_see_everything_technical_detail_history_and_export`, `Operation_engineers_do_day_to_day_work_but_not_structure_assignment_archive_or_users` (engineer creates environment, contract, product with module and feature, case; is refused client and region creation, archive, triage, assigning someone else, handovers and user administration), `Removing_a_role_takes_effect_at_once_and_nobody_changes_their_own_role`; scope-isolation assertions in AC02/AC06/AC07/AC11/AC20 and the restore drill replaced by "same picture for both roles" checks (the restore drill now proves a deactivated account stays refused).
- `tests/e2e`: **12 passed, 0 failed**. New: TIO Manager sees Administration with a single Role choice; an Operation Engineer works on all clients without Administration or client creation; Products journey (create product, add module and feature).
- Found and fixed: the product version list returned HTTP 500 because the version label and its concurrency token serialized to the same JSON name (`version`); the token is now `rowVersion`.

## Release 2.4.0 — 20 Oct 2026 (microservices)

- `dotnet test tests/TioHub.Tests`: **97 passed, 0 failed**. New `AC03b_MicroserviceDeployment`: an Operation Engineer defines three microservices on a product (duplicate name refused), deploys Importer + PlateLookup on the application server and Workflow on the workflow server, adds Importer to a second server (one component, two hosts, role taken from the microservice), unticks PlateLookup (server removed, reported as "not running on any server"), and is refused another product's microservice, a logical endpoint and a server of another environment; the product page counts installations and servers per microservice.
- `tests/e2e`: **13 passed, 0 failed**. New journey: add two microservices to PSOP, open the PSOP Main installation, choose both on the application server, see them on the server row.

## Release 2.5.0 — 20 Oct 2026 (microservice versions, application developers)

- `dotnet test tests/TioHub.Tests`: **97 passed, 0 failed**. `AC03b_MicroserviceDeployment` extended: three versions with release notes (newest first with numeric ordering — 1.10.0 above 1.2.0), duplicate number refused, secrets in release notes refused, notes editable, renaming a version refused, latest version shown on the product; application developers saved in order with Lead/Developer roles, an unknown role refused, developers listed on the product list.
- `tests/e2e`: **13 passed, 0 failed**. Products journey extended: no Owning team field, add a lead developer, add a microservice, add version 1.0.0 with two lines of release notes and see them on the microservice page.

## Release 2.41.0 — 29 Oct 2026 (attachments workspace, A74)

- Release script `build/Build-Release.ps1` on the clean commit `d5eaeb4` (`TIOHUB_TEST_SQL=(localdb)\TioHubQALocalDB`): front-end build, `dotnet test` (Release) **269 passed, 0 failed**, publish. The first attempt of the script stopped on one failure of `AC15_RestoreDrill.Backup_restores_into_an_isolated_database_with_sign_in_scope_records_and_audit`; the test then passed alone and in two further full runs (269/269 each). Its failure message was not captured, so the cause is not known (intermittent; not related to attachments). Repackaged with `-SkipTests` after this entry was added (documentation only; `BUILD-INFO.txt` names the final commit); the SHA-256 is in `release/TioHub-2.41.0.zip.sha256`. No migration: `database/01-schema.sql` is byte-identical to 2.40.1.
- Package checks: assembly version `2.41.0+<commit>`, entry chunk 882,787 bytes, attachments workspace in its own chunk, no `appsettings.Development.json`, connection string placeholder with Windows authentication (no secrets).
- Before packaging: typecheck clean; Vitest **47/47**; .NET **269/269** (Debug, 1 new test for `GET /attachments/{id}/preview`); Playwright **142/142**: 141 in the full run plus `attachments-tab.spec.ts`, which failed there on its first request to a just-started server (HTTP 412 on `GET /api/v1/clients` while the page's own start-up requests were running). The test now waits for the page to finish loading first, and passed on two fresh servers. The 412 on a GET looks like an existing race when a session's first requests run in parallel; not investigated further.
- Browser checks against the API with the production security headers: PDF, image and text previews inline; upload with a refused `.exe`; filters, sorting and pages together; single and bulk delete with confirmation; drawer at 1000 px; no horizontal scrolling at 375 px; delete hidden for a user without the Delete right.
- Not covered: the acceptance suite against the running package, IIS installation and `Upgrade-TioHub.ps1` on a real server, Windows (Negotiate) and forms sign-in against the package, PDF preview outside Edge/Chromium, and the actual UAT environment and its database.

## Release 2.40.1 — 29 Oct 2026 (UX audit remediation UX-001 … UX-005)

- Release script `build/Build-Release.ps1` on the clean commit `a0f3eb1` (`TIOHUB_TEST_SQL=(localdb)\TioHubQALocalDB`): front-end build, `dotnet test` (Release) **268 passed, 0 failed**, publish. Repackaged with `-SkipTests` after this entry was added (documentation only; `BUILD-INFO.txt` names the final commit); the SHA-256 is in `release/TioHub-2.40.1.zip.sha256`. No migration: `database/01-schema.sql` is byte-identical to 2.40.0.
- Package checks: assembly version `2.40.1+<commit>`, entry chunk 881,993 bytes, notifications and sign-in chunks separate, no `appsettings.Development.json`, no secrets in the configuration or deploy scripts.
- Before packaging: .NET **268/268** in three consecutive full runs after the order-dependent `A73_ClientMap` test was fixed (`751febd`); typecheck clean. Vitest 42/42 and Playwright 141/141 are from the remediation commit `68d85f4` (entry below); the front end is unchanged since then.
- Not covered: the acceptance suite against the running package, IIS installation and `Upgrade-TioHub.ps1` on a real server, Windows (Negotiate) and forms sign-in against the package, and the actual UAT environment and its database.

## UX audit remediation — 29 Oct 2026 (UX-001 … UX-005, branch claude/ux-audit-remediation)

Isolated `(localdb)\TioHubQALocalDB`, Playwright port 5196, Edge. Details: [UX-AUDIT-REMEDIATION-2026-10-27.md](UX-AUDIT-REMEDIATION-2026-10-27.md).

- `dotnet test tests/TioHub.Tests`: **268 passed, 0 failed** (one earlier run: 267/268, the intermittent `A73_ClientMap` test; it passed alone and in the next full run).
- `src/web`: typecheck passed; Vitest **42 passed** (+2 `LoadBoundary`); build passed, entry chunk 881.99 kB (was 907.43 kB, over the 900 kB limit); `npm audit --omit=dev` 0 vulnerabilities.
- `tests/e2e`: **141 passed, 0 failed** (125 existing + 16 in `ux-remediation.spec.ts`). The GUI-13 budget assertion now uses Vite's kB (1000 bytes).

## Release 2.40.0 — 29 Oct 2026 (Client Map redesign; local UAT of the package)

- Release script `build/Build-Release.ps1`: front-end build, `dotnet test` (Release) **268 passed, 0 failed**, publish, `release/TioHub-2.40.0.zip` (SHA-256 `9863fcbea780dec5ee334df40b8473d048a844e5f5f6d8b216448733779e44ce`, after the release notes and test results were added to the package). Built from uncommitted changes on top of `930643a` (`BUILD-INFO.txt` says so). No migration: `database/01-schema.sql` is byte-identical to 2.39.0.
- Before packaging: typecheck and production build clean; Vitest **40/40** (new `clientMapModel.test.ts`: per-country sums, region filter, sorting, search, layers, client status, and an ISO code and region for every country in `Common/Countries.cs`); .NET **268/268** (new `A73_ClientMap`: products and project manager on map clients, `/assets?country=`); Playwright on the source build **125/125** (new `client-map.spec.ts` 6 tests; `frame-smoke`, `journeys` and `client-logos` adapted to the full-width map).
- Local UAT of the package (throwaway LocalDB database created with the 2.39.0 schema script, dropped afterwards; Development sign-in, fictional data):
  - **Package on the 2.39.0 schema** with `Database:ApplyMigrationsOnStartup=false`: the readiness gate accepted it, the API answered ready, no errors in the log.
  - **Acceptance suite against the running package** (`tests/e2e/playwright.uat.config.ts`): first package build **125/125**. After a CSS-only fix (the chevron of the details panel's bottom links wrapped), the rebuilt package ran **122 passed, 1 failed, 2 not run**: on the reused database the logo test's client sat below the fold of the details table and its lazily loaded logo had not loaded. The test now scrolls the row into view. The logo and map specs (10 tests) then passed against the package.
- Screenshots compared with the target design at 1600, 1280 and 820 px (dark toolbar and layers, country explorer, dark map with blue shading and numbered badges, country details tabs, drawers on tablets).
- Not covered: IIS installation and `Upgrade-TioHub.ps1` on a real server, Windows (Negotiate) and forms sign-in against the package, a screen-reader session, and the actual UAT environment and its database.

## Release 2.39.0 — 28 Oct 2026 (client logos, notification redesign, Configuration navigation; local UAT of the package)

- Release script `build/Build-Release.ps1`: front-end build, `dotnet test` (Release) **267 passed, 0 failed**, publish, `release/TioHub-2.39.0.zip` (SHA-256 `9d82ea668be2cc22dac91bcdd4893ac54b9e5e20691eb8f37d34a87d2a12a96c`, after the release notes and test results were added to the package). Built from uncommitted changes on top of `a09cc3f` (`BUILD-INFO.txt` says so).
- Before packaging: Vitest **33/33**; typecheck and production build clean; Playwright on the source build **118/118** (new: `client-logos.spec.ts` 4, `notifications-redesign.spec.ts` 7).
- Local UAT of the package (throwaway LocalDB databases, dropped afterwards; Development sign-in, fictional data; no shared or UAT database was used):
  - **Schema script, empty database:** `database/01-schema.sql` applied twice without errors; 27 migrations, last `20261028130133_NotificationResolution`; the three logo columns and `ResolvedAt` exist.
  - **Upgrade with data:** a database created with the 2.38.0 script and filled by the 2.38.0 package (3 clients, 6 cases, 37 notifications); the 2.39.0 script applied twice without errors; every row kept, new columns empty.
  - **Package on the upgraded database** with `Database:ApplyMigrationsOnStartup=false`: the readiness gate accepted the schema, the API answered ready, no errors in the log.
  - **Acceptance suite against the running package** (`tests/e2e/playwright.uat.config.ts`): **117 of 118 passed** (7.4 min). The one failure (*a project holds its contracts*) was a timing race in the test — it checked the *Project* field before the click on *+ Contract* had opened the form (2 of 3 repeats passed). The test now waits for the contract form; afterwards it passed 5 of 5 against the package. No product change was needed.
- Not covered: IIS installation and `Upgrade-TioHub.ps1` on a real server, Windows (Negotiate) and forms sign-in against the package, a screen-reader session, and the actual UAT environment and its database.

## Release 2.38.0 — 28 Oct 2026 (Reporting Center redesign, Cases Report Builder; local UAT of the package)

- Release script `build/Build-Release.ps1`: front-end build, `dotnet test` (Release) **256 passed, 0 failed**, publish, `release/TioHub-2.38.0.zip` (SHA-256 `f4ae667b0571e381a0a18d928fef22536a8338777ea664cb27c67075349054b6`). Built from uncommitted changes on top of `a09cc3f` (`BUILD-INFO.txt` says so).
- Before packaging: Vitest **9/9**; Playwright on the source build **96/99** in the full run, the 3 failures (an ambiguous "More" button selector once the header got its own *More* list) fixed and re-run with the builder and GUI specs (27/27).
- Local UAT of the package (scratch LocalDB databases, Development sign-in, fictional data; no shared or UAT database was used):
  - **Schema script, empty database:** `database/01-schema.sql` applied twice without errors; 25 migrations, last `20261028080005_ReportBuilder`; the `reporting` schema holds the three new tables.
  - **Upgrade with data:** a database created with the 2.37.0 script and filled by the 2.37.0 package (6 cases, a catalog Excel export, a weekly schedule); the 2.38.0 script applied twice without errors; the rows were kept (the export and the schedule stay catalog items), and `IX_Case_CreatedAt` exists.
  - **Package on the upgraded database** with `Database:ApplyMigrationsOnStartup=false`: the readiness gate accepted the schema, the API answered ready, and the 2.37.0 schedule and export appear in the new Scheduled reports and Export history areas.
  - **Acceptance suite against the running package** (`tests/e2e/playwright.uat.config.ts`, new): **99 passed, 0 failed** (7.2 min), including the A70 navigation, builder, saved report, background Excel/PDF export, schedule and template journeys, and every earlier journey.
- Not covered: IIS installation and `Upgrade-TioHub.ps1` on a real server, Windows (Negotiate) and forms sign-in against the package, a screen-reader session, and the actual UAT environment and its database.

## Release 2.28.0 — 22 Oct 2026 (Measured SLA compliance)

- `dotnet test tests/TioHub.Tests`: **134 passed, 0 failed**. New `SlaClockTests` / `CaseSlaTests` (18, no database): calendar hours; Sun–Thu 08:00–17:00 Asia/Dubai across the weekend and a case opened on Friday; the Berlin daylight-saving change; overlapping pauses counted once; incomplete calendars give no deadline; response and resolution one minute before, exactly at (met) and one minute after the deadline; pending turning breached; missing contract, target, basis or support hours never met; internal and cancelled not applicable; customer waiting pauses only with the contract option (vendor waiting never), an open wait moves the deadline; cases opened before first-response tracking are not measurable unless a response is recorded, closed before resolution times were recorded not measurable; snapshot business hours; idempotent evaluation. New `AC61_ContractualSla`: contract of another client and on internal work refused; snapshot and deadlines at creation; no contract → not applicable with a reason; editing the contract keeps earlier snapshots, new cases take the new target; first response not in the future / before the case / without a channel, refused for an account without a role, recorded once (409), timeline event; progress *sent to the customer* records it, internal progress does not; validation resolves, rejection clears, close and reopen keep the first resolution; customer waiting pauses (≈180 min); a breached response shows at once and the sweep stores it with the overrun; contract change rules and removal; list filters `contractId`, `sla`; dashboard counts, rates, overall, open-and-breached, by contract and priority, each equal to its drill-down; narrowing to another contract gives no rate; deleting a contract with everything that belongs to it unlinks its cases and clears their measurement. `AC20` updated for the new contract SLA note.
- `tests/e2e`: **43 passed, 0 failed**. New journey *Measured SLA compliance*: create a case with the contract chosen, the Contractual SLA panel, record the first response once, the timeline, contract page → its cases, the SLA list filter, the dashboard band with its definition and a tile opening the filtered cases. Command Center journey: nine figures and the SLA band instead of the not-available statement; contract journey: new note. *Copy a server from R1 to R2* now filters the growing server table first (failed once on page size, not on SLA).
- Schema script regenerated (migration `CaseContractualSla`, additive only) and run three ways: copy of the UAT database (re-run is a no-op), empty database, 2.10 backup; new case and contract columns present, existing cases *Not applicable* until the start-up backfill.
- Checked with screenshots on the development data at 1920×1080, 1366×768 and 768×1024 (dashboard band, case panel, filtered list): no horizontal overflow, no console errors. Found in review and fixed: a contract removed by *Delete everything* left its cases' earlier results in place (the unlink bypasses the save hook) — they are now cleared at once and by every sweep.

## Release 2.27.0 — 22 Oct 2026 (Operations Command Center)

- `dotnet test tests/TioHub.Tests`: **115 passed, 0 failed**. New `AC60_OperationsCommandCenter`: an account without a role is refused; an unknown or incomplete period is refused; a new client shows zero open cases and nothing measured (no invented rates), a 7-day period gives daily buckets; with a case due in 3 hours, an escalation past its response target (level 2, linked to that case) and an Unavailable condition report: one case approaching, one active and overdue escalation with highest level 2, response measured 1 / met 0, resolution not yet measured, the attention row names the missed response and the case, the environment is listed; the action list gives CaseDueSoon High (High priority), EscalationOverdue Critical and EnvironmentCondition Critical, every item has a severity; `/cases?due=24h` returns the case; *my work* for the escalation owner shows it, for someone else not.
- `tests/e2e`: **42 passed, 0 failed**. New journey *Operations Command Center*: the eight figures are links; the queue's first row has a severity and an issue-type filter shows only that kind; a custom period shows its dates and renames the trend; *My work* and *Reset filters*; six contract health tiles; the *Measured SLA compliance is not yet available.* statement; environments not reported healthy; data quality with severity and a working link. Earlier dashboard journeys updated for the new title, the attention queue, *Reset filters* and *Overdue payments*.
- Checked with screenshots on the development data at 1920×1080, 1366×768 and 768×1024: no horizontal overflow, no console errors. Fixed after review: the period hint made the filter bar uneven (moved to one line under it), *Targets met* showed *Not available* although a resolution target was measured (now all measured targets together), the record priority ran into the severity badge, the *Show* toggle wrapped at 1366 px.
- No database change; the schema script is unchanged from 2.25.0.

## Release 2.26.0 — 22 Oct 2026 (Executive overview and Client map on separate pages)

- `dotnet test tests/TioHub.Tests`: **114 passed, 0 failed** (no server change).
- `tests/e2e`: **41 passed, 0 failed**. The dashboard journeys now start on the Client map (keyboard on the Saudi Arabia badge, the side panel, *Show the overview for Saudi Arabia* → the overview filtered to it, then the figure switch on the map) and check that the overview's section bar has no *Map* and that its *Client map* button opens the map with layers, scale, full screen and client markers.
- Defects found and fixed: map badges left at the positions of the previous zoom (first fit animated, markers drawn during the animation; diagnosed with temporary logging in the journey); a client popup closing when a flight ended. The marker journey was run three times in a row without failure.
- Test upkeep: six journeys looked for a newly added row in tables that grow with every run of the persistent E2E database (escalation channels, server types, sub-clients, project team roles, teams, the client's escalations, a copied environment's servers) or in a row whose name became empty; they now filter the table first or find the row by its link.
- No database or API change.

## Release 2.25.0 — 22 Oct 2026 (version release notes and features; teams into project teams)

- `dotnet test tests/TioHub.Tests`: **114 passed, 0 failed**. New `AC57_VersionReleaseNotesAndFeatures`: a feature of another product and a new name that already exists are refused; a version is created with release notes, an existing feature and a new one (blank names ignored), and both features show it as *introduced in*; editing the list leaves the dropped feature on the product without a version; a feature names a version itself, and a version of another product is refused; deleting a version keeps its features.
- `tests/e2e`: **41 passed, 0 failed**. New journeys: a version with release notes, a picked and a new feature, shown in the table and the notes view, and the feature's *Introduced in*; a new client takes the TIO Operations team into its project team, and single members can still be added.
- Checked in the browser: the version dialog on PSOP (notes, new-feature input); the client form adding ITD (one active member, role to choose). Fixed while testing: a team without active members was reported as *already on the team*.
- Schema script verified three ways before the UAT upgrade: a copy of the current UAT database (upgraded, re-run with no change: 18 migrations), an empty database and the 2.10.0 backup; the new column exists in each.

## Release 2.24.0 — 22 Oct 2026 (edit and delete product modules, microservices, features and versions)

- `dotnet test tests/TioHub.Tests`: **113 passed, 0 failed**. New `AC56_ProductPartsEditAndDelete`: an unused product version label is corrected, a used one cannot be renamed or deleted (409 with *used by installations*), the unused one is deleted; a microservice version number is corrected while no server runs it, deleted, and the microservice is deleted with its remaining version; deleting a module unlinks its feature; the feature is deleted and the deletion is audited. `AC03b` now expects a duplicate microservice version number to be refused (renaming an unused number is allowed since A56).
- `tests/e2e`: **39 passed, 0 failed**. New journeys: on a new product, add a module, feature, microservice and version, correct the version label, then delete all four from their rows; on PSOP, deleting a version that installations use is refused and the dialog says why. The access journey's *Module* field lookup was made exact (the new row buttons are also named after modules).
- Checked in the browser: the PSOP versions table with Edit and Delete per row.
- Not covered by an automated test: the refusal for a microservice that is deployed (same check pattern as the versions).
- No database change.

## Release 2.23.0 — 22 Oct 2026 (reviews and references removed; team members; time zones; deployment package)

- `dotnet test tests/TioHub.Tests`: **112 passed, 0 failed**. New `AC52_ReviewsAndDocumentReferencesRemoved` (`/reviews` and `/documents` answer 404; adding a server refreshes the environment's inventory review) and `AC53_TeamMembersRolesAndProducts` (the list holds the default roles; a role outside the list and an unknown product are refused; an engineer cannot change members; a member is added with a new listed role and a product given in lower case is stored as its code; edited to another role, no products and inactive; removal is refused for an engineer and works for the manager, leaving the user). Updated: the environment review test now expects a save to confirm the environment, and the secrets test that the document endpoint is gone. The restore drill caught an extra audit row from importing typed team roles; the sample data now uses listed roles.
- `tests/e2e`: **37 passed, 0 failed**. New journeys: a team is created, a member added with a listed role and a product chip, edited to another role without products, and removed; the role list is under Configuration; the new-case due time zone is a list (Asia/Dubai chosen); DEMO-NTA's tabs contain no review or reference section.
- Defects found and fixed while testing: the member dialog stayed open after a successful edit (an empty 204 answer was taken as failure); dashboard client markers could cover the country badges when the test data concentrated many clients in one country (markers now appear only for the opened country or from zoom 6).
- Deployment scripts: PowerShell syntax check of all three scripts; `Install-TioHub.ps1 -CheckOnly` on the build machine (correctly reports what is missing and changes nothing); `-DatabaseOnly -CreateDatabase` against a scratch LocalDB database (database created, schema applied, application login for `NT AUTHORITY\NETWORK SERVICE` with the audit deny), re-run as a no-op; `Backup-TioHub.ps1` against the same scratch database; the scratch database and login were dropped afterwards. The IIS steps and `Upgrade-TioHub.ps1` were not run here (no changes to this machine's IIS); their first real run is on the target server.
- Defects found by these runs and fixed: `database/02-app-login.sql` never compiled (`DB_NAME()` inside `EXEC(...)` is not allowed; now read into a variable) — it had not been exercised because the local UAT uses LocalDB with the developer's own identity; and `sqlcmd -v` cannot pass an identity containing a space (the default `IIS APPPOOL\TioHub`), so the installer now fills the identity into a temporary copy of the script. The dashboard client-marker and team-dialog fixes above were found in the browser.
- First run on a real target (owner, 22 Oct 2026): `-CheckOnly` reported the ASP.NET Core Module missing although the Hosting Bundle 10.0.13 was installed — the check looked in `System32\inetsrv`, but the bundle installs it under `Program Files\IIS\Asp.Net Core Module\V2` and records it in the registry. Fixed; the package was rebuilt.
- Second real run: with the default pool identity the SQL login step failed (`IIS APPPOOL\TioHub` not found), because the login was created before IIS had created the pool that brings that identity into existence. The login step now runs after the pool is created; a rerun after an interrupted installation continues (existing pool reused, files copied again); SQL output shows only errors. Re-tested on scratch LocalDB with an explicit identity, without one (login deferred) and with an unknown account (error shown, script stops); scratch database and login dropped.
- No database schema change (`has-pending-model-changes`: none); the schema script is unchanged from 2.22.0.

## Release 2.22.0 — 21 Oct 2026 (modernized dashboard, Leaflet map)

- `dotnet test tests/TioHub.Tests`: **110 passed, 0 failed** (no server change).
- `tests/e2e`: **35 passed, 0 failed**. New journey *modern overview*: the section bar marks Overview, a click on *Contracts & SLAs* scrolls the heading into view and marks it; the *Needs attention* strip links to lists (or says all clear); the Leaflet layer control holds Muted, Standard, No base map, Country shading and Clients; the scale is shown; full screen opens and Esc closes it; opening Saudi Arabia shows a marker per client, a marker's popup opens the client inside the app. The existing dashboard journey (KPI drilldown, keyboard on the country badge, side panel, filter, figure switch, table view) passes unchanged.
- Checked by hand in the browser at 1280 px and 375 px: attention chips, icon cards, three chart columns per band, the sticky section bar under the top bar, the muted base map, UAE with its three client markers and the Qatar and Oman neighbours, a popup and its link, full screen, no horizontal overflow on a phone.
- Defects found and fixed while testing: the section bar slid under the top bar; the highlighted section could jump to a neighbour after a click (now follows the scroll position); a country with 27 clients made the marker ring wider than the map (grid layout for more than 8), and neighbouring countries' markers overlapped (only the opened country's clients are shown); the currency table was cut off in narrow columns.
- No database or API change; the schema script and OpenAPI document are unchanged from 2.21.0.

## Release 2.21.0 — 21 Oct 2026 (payments on the dashboard and in the notifications center)

- `dotnet test tests/TioHub.Tests`: **110 passed, 0 failed**. New `AC50_PaymentsOnDashboardAndNotifications`: a contract with an overdue (invoiced), a due, a later and a paid payment in EUR — an unknown state is refused; the default list holds the overdue and due ones in date order (overdue 5 days late); the summary gives 1,000 overdue and the due amount in EUR and one later payment; *paid*, *open* and *mine* (the contract owner sees 3, the manager none) work; the dashboard has the overdue bucket first, seven month columns, the EUR amounts and the next three payments; the action list counts 2 *PaymentDue* items linked to the contract; after the scan the Payments category holds a *PaymentDue* and a *PaymentOverdue* notice for the owner and nothing that is not a payment reminder; an unknown category is refused.
- `tests/e2e`: **34 passed, 0 failed**. The contract terms journey continues: the new payment is found under Notifications → Payments → *Due within 14 days* (57,500.00 AED, *Due soon*, *in 5 day(s)*), the reminders section is shown, and the dashboard has the *Payments due* figure, the *Contract payments* band and *Next payments*.
- Checked by hand in the browser: the *Payments due* figure (1, 60,000.00 AED due within 14 days), the band with the month chart, the AED amounts table and CT-1001 in *Next payments*; the Payments tab with its figures, state buttons, table and the reminder. A layout fault (date and contract title running into their second line) was fixed.
- No database change (`has-pending-model-changes`: none); the schema script is unchanged from 2.20.0.

## Release 2.20.0 — 21 Oct 2026 (editable attachment storage; contract terms and payments)

- `dotnet test tests/TioHub.Tests`: **109 passed, 0 failed**. New `AC48_AttachmentStorageSettings`: an engineer cannot read the storage settings; a blocked type (.exe), a size over the limit and a folder inside the web folder are refused; moving to a new folder moves an uploaded file (gone from the old folder, same bytes downloaded), the new files-per-upload limit applies at once, the attachment keys are not in the general settings and the move is audited; moving back restores the configured folder. New `AC49_ContractTermsAndPayments`: an unknown time zone, amounts without a currency, payment percentages over 100, a paid row without a date and a completion over 100 % are refused field by field; Sun–Thu 08:00–17:00 (Asia/Dubai), two phases, fees totalling 150,000 and three payments are saved (the past one flagged overdue); 24 × 7 replaces days and hours, an edited fee keeps its row, removed rows go; the scanner raises *Payment overdue* (45,000.00 AED) and *Payment due* (60,000.00 AED) for the owner and managers but nothing for the payment 200 days out.
- `tests/e2e`: **34 passed, 0 failed**. New journeys: a contract with Sun–Thu support (presets, 24 × 7 on and off), time zone from the list, a phase, two fee lines in AED (total 115,000.00 AED), a payment due in five days, shown on the detail page; the attachment storage dialog refuses .exe and saves a new files-per-upload value, then restores it. The project-contracts journey now filters its table first (earlier runs had filled the first page).
- Checked by hand in the browser: CT-1001 edited to Sun–Thu 08:00–17:00 (Asia/Dubai) with a 60 % phase, 120,000.00 AED of fees and a payment due (its old text "Mon–Fri 07:30–15:30" kept as support notes); the storage dialog saving a new limit.
- Schema script verified three ways before the UAT upgrade: a copy of the current UAT database (upgraded, re-run with no change: 17 migrations), an empty database and the 2.10.0 backup; the three contract term tables exist in each and the existing 24×7 contract was marked.

## Release 2.19.0 — 21 Oct 2026 (personal notes)

- `dotnet test tests/TioHub.Tests`: **107 passed, 0 failed**. New `AC47_PersonalNotes`: a notebook and section are created on first use; saved content loses scripts, `onclick`, `javascript:` links and an outside image while keeping bold text, a to-do item and an https link; a project link carries its client; the TIO Manager and an administrator cannot list, search, open, change, delete or add pages to the owner's section (404 / refused) and the change history does not contain the note; search and client filters find it for the owner; a stale save is refused with 412; the link can be made personal; a pasted image is stored under the attachment folder, served to the owner and 404 for others, and kept in the page; a sub-page goes to the recycle bin with its page and comes back with it; restore and permanent delete work and remove the file from disk; deleting a linked client clears the link (page kept, *link gone*) and the delete preview mentions no note; notebook and section validation, and the last notebook cannot be deleted.
- `tests/e2e`: **32 passed, 0 failed**. New journey *Notes*: write a page with bold text and a to-do list (autosaved), add a sub-page from the page menu, link the page to DEMO-NTA and find it on the client's *My notes* tab, search by its text, sign in as another user (the page is "not yours" and search finds nothing), delete it to the recycle bin and restore it.
- Checked by hand in the browser: the three-pane workspace at 1440 px (no side menu; notebooks › sections, page list, editor with toolbar and save state), a picture inserted through the toolbar and saved in the page, the client link, the client's *My notes* tab, a sub-page saved under its page, and the API as another user (404, empty searches).
- Defect found and fixed: restoring a page left its sub-pages in the recycle bin.
- Schema script verified three ways before the UAT upgrade: a copy of the current UAT database (upgraded, re-run with no change: 16 migrations), an empty database and the 2.10.0 backup; the four `notes` tables exist in each.

## Release 2.18.0 — 21 Oct 2026 (attachments stored on disk)

- `dotnet test tests/TioHub.Tests`: **106 passed, 0 failed**. New `AC46_Attachments` (files in a per-run temporary folder, 1 MB limit): an executable, an empty file, a file over the limit and an unknown record are refused; two files are attached to a case and listed with size and SHA-256 (a name like `..\..\notes.txt` is stored as `notes.txt`); the content is a file under the configured folder; another engineer downloads identical bytes as an attachment with its name; that engineer cannot remove it, the uploader can, and the file leaves the disk; a server, a contract and a client take files; deleting the case removes its files; *delete everything* on the client lists Attachments and removes their files.
- `tests/e2e`: **31 passed, 0 failed**. New journey: on a server page a refused `.exe` is explained before upload, two files are uploaded with a description, one is downloaded under its name, both are removed; a letter is attached to an escalation and removed.
- Checked by hand in the browser: a contract's *Contract and SLA documents* panel (refused `.exe`, upload, download of the same text, removal — the file left the disk folder; the database held only the metadata columns), and the storage folder shown under Settings.
- Defect found and fixed during testing: the file store was first kept in a static field, which a second test host replaced; it is now passed to each delete endpoint.
- Schema script verified three ways before the UAT upgrade: a copy of the current UAT database (upgraded, re-run with no change: 15 migrations), an empty database and the 2.10.0 backup; the `files.Attachment` table exists in each.

## Release 2.17.0 — 21 Oct 2026 (copy servers to several environments, and within an environment)

- `dotnet test tests/TioHub.Tests`: **105 passed, 0 failed**. New `AC45_CopyServerToManyEnvironments`: no target, the same target twice, the same environment without a rename and another client's environment are refused, and a refusal copies nothing anywhere; one request copies PSOP-APP1 into the same region's Staging (same name), the other region's Production (renamed) and its own environment as PSOP-APP2; the duplicate keeps its CPU and volume and runs the same component of the same installation, without a second installation; a clash in one target names it ("R1 / Staging") and rolls everything back. The earlier copy test now expects a same-environment copy without a new name to be refused as a name clash.
- `tests/e2e`: **30 passed, 0 failed**. New journey: from a server page, copy it next to itself and into the other region's Production in one go, with per-target renames and preview. The two earlier copy journeys use the new target list. Two journeys were made independent of data left by earlier runs (filter the table before looking for a new row).
- Checked by hand in the browser on the dev data: copying a server into its own environment, another environment of its region and two other regions at once — suggestions R1 → R2/R3 and app01 → app03 (app02 existed), a deliberate clash refused with the environment named, then a successful copy with notes about a component whose installation is missing in the targets; the four test copies were deleted afterwards.
- No database change (`has-pending-model-changes`: none); the schema script is unchanged.

## Release 2.16.0 — 21 Oct 2026 (delete with dependencies; time zone list)

- `dotnet test tests/TioHub.Tests`: **104 passed, 0 failed**. New `AC43_DeleteWithDependents`: a client with a region, environment, two servers, a volume, a firewall rule, a project and contract, a case, a commitment, an escalation, a boundary and a sub-client — the plain delete is refused; the preview needs the Delete right and counts each kind exactly, with links for the environment; the sub-client is listed as *kept, unlinked*; an item deleted on its own disappears from the preview; *delete everything* removes the client, servers, case and contract, leaves the sub-client as a main client and another client untouched, and writes an audit entry; the same works for one environment. The forms-setup test now checks that the computer's zone becomes the administrator's and the hub default.
- `tests/e2e`: **29 passed, 0 failed**. New journeys: delete a client from its page — the dialog lists the groups, one escalation is deleted from the list, the servers open to their links, *Delete everything* stays disabled until confirmed, then client and environment are gone; the default time zone list (over 300 zones, *Use this computer's time zone*, saved and shown with its offset) and the commitment form's zone list.
- Checked by hand in the browser: the dialog for a real-size client (98 related records: main groups first, details summarised, cancel leaves everything), the DefaultTimeZone dialog preselecting the computer's zone (Asia/Dubai) and saving it.
- No database change in this release (`has-pending-model-changes`: none); the schema script is unchanged from 2.15.0.

## Release 2.15.0 — 21 Oct 2026 (escalation management)

- `dotnet test tests/TioHub.Tests`: **103 passed, 0 failed**. New `AC41_Escalations`: an unknown channel, someone else as owner (engineer), a future receipt and a case of another client are refused; the escalation gets an `ESC-` reference and is overdue while unacknowledged past its response target; a logged e-mail reply without a note is refused, with a note it acknowledges the escalation and clears the overdue flag; levels go 1 → 3 and no further; closing straight from Acknowledged is refused, resolving needs the resolution, reopening a closed escalation needs a reason; the timeline holds 8 entries; a new channel is accepted at once and cannot be deleted while used; the owner assigned by the manager is notified; the dashboard counts escalations by channel; deletion needs the Delete right and removes the timeline.
- `tests/e2e`: **27 passed, 0 failed**. New journey *Escalations*: add a channel on Configuration → Escalation channels, record an escalation through it with a contact, log an e-mail reply (acknowledged), raise to level 2, resolve with a resolution, find it on the client's Escalations tab, and see the used channel refused for deletion. The firewall-rule journey now uses *Find server* (the e2e client has 255 servers after many runs, more than the 200 the list loads — the reason for that fix).
- Checked by hand in the browser: new escalation form, detail page with timeline, log communication, raise level, resolve (missing resolution refused), edit, list, dashboard KPI and Escalations band, Escalation channels page with usage counts.
- Defects found and fixed (A42): default times on a directly opened form were saved as UTC; `index.html` served for deep links could be cached across an upgrade; the firewall rule server lists stopped at 200 servers.
- Schema script verified three ways before the UAT upgrade: a copy of the current UAT database (upgraded, re-run with no change: 14 migrations, 70 configuration values), an empty database and the 2.10.0 backup; in each, the `Escalation` table exists and the 4 channels are seeded.

## Release 2.14.0 — 20 Oct 2026 (firewall rules, contacts, deletion, notifications, tables, dashboard)

- `dotnet test tests/TioHub.Tests`: **102 passed, 0 failed**. New `AC37_DeleteContactsNotifications`: a server owner's contact details are stored field by field (an invalid phone is refused); a boundary names a person who is not a hub user, and a typed person together with a hub user is refused; deleting needs the Delete right (403 for the engineer); a server still used by a firewall rule is refused (409 naming firewall rules), then deleted with its volume once the rule is gone; an environment that still has a server is refused; an unused configuration value is deleted and a used one refused; an unused team is deleted; an unknown team role is refused; the engineer is notified of joining a project team and of a case the manager assigned, mark read and read-all work, and the manager gets no notice for their own action. `AC05_FirewallRules` replaces the dependency test: same server, another client's server, an invalid port and missing ports for TCP are refused, as is a missing purpose; ports are normalised ("443,8080 - 8090" → "443, 8080-8090"); ICMP needs no ports; the list filters by client, server and text; the server page lists its rules; update with version and delete without; the case impact lists the rule of an affected server and reaches the installation on the other side; the old `/network/endpoints` route returns 404. AC04/AC12 updated for the removed provenance and network endpoints; team-role errors now point at `team[n].role`.
- `tests/e2e`: **26 passed, 0 failed**. New journeys: firewall rule recorded, searched, shown on the server page and deleted; table filter, row count, header sort and CSV download, a configuration value deleted from its table and an in-use one refused; a team deleted from the Teams table; a boundary with a typed responsible person (invalid e-mail refused, contact shown); a server owner typed with e-mail and mobile (mail link, no provenance panel); notifications bell and page. Updated: Roles and Rights pages (tick saves at once, TIO Manager locked, unused role deleted), team role dropdown, dashboard map (a country click shows its clients; filtering is a separate button; the figure switch; Contracts & SLAs band).
- Defects found while testing and fixed: the Rights tick waited for the server before showing (now immediate, undone on failure); the table filter label repeated the table name and clashed with form labels; obsolete data-quality findings of removed rules stayed open (the migration now clears them).
- Checked by hand in the browser: dashboard at 1440 px (KPI band, map with figure switch, fly-to and country panel, all chart bands), firewall rule dialog, configuration delete (unused value deleted, Production refused with "used by 15 record(s)"), notifications page, Rights matrix, team role dropdown, server owner and boundary contact cards.
- Schema script verified three ways before the UAT upgrade: a copy of the current UAT database (upgraded, then re-run with no change: 13 migrations, 66 configuration values both times), an empty database and the 2.10.0 backup; in each, the network tables are gone, `FirewallRule` exists and the 6 project team roles are seeded.

## Release 2.13.0 — 20 Oct 2026 (configuration per list, configurable types)

- `dotnet test tests/TioHub.Tests`: **101 passed, 0 failed**. New `AC34_ConfigurableTypes`: a type value without a category is refused; "Pre-production" gets the code `PreProduction…`; an environment with it stores the configured type; an "Other"-category type needs a description; an unknown type is refused and built-in names still work; a server type in the Logical-endpoint category refuses CPU and is counted as a logical endpoint, not a VM; the asset list filters by the configured type; a contract takes a configured type; usage counts, reordering (seen in /reference) and retiring work, and a retired type stays valid on its record but is refused for a new one. All earlier tests pass unchanged (the API stays compatible).
- `tests/e2e`: **20 passed, 0 failed**. New journey *Configuration*: overview, Server types page, add "Container host" behaving as Physical server, the old /admin/reference address leads to the overview, the server form offers the new type and the server list shows it.
- Schema script verified three ways before the UAT upgrade: a copy of the current UAT database (run twice, no errors), an empty database and the 2.10.0 backup; every server, environment, contract and case got its category and the 20 type values were seeded.

## Release 2.12.0 — 20 Oct 2026 (ease of use)

- `dotnet test tests/TioHub.Tests`: **100 passed, 0 failed** (no server change).
- `tests/e2e`: **19 passed, 0 failed**. New journey *Ease of use*: a click on a client row's country cell opens the client; "+ New" lists Case and closes with Escape; the header search opens the search dialog. Updated journeys use the "+ Add" and "More" menus and the renamed server form ("Server name", "Add server").
- Reviewed at 1440, 768 and 390 px wide: header, menus and the server form fit; on a phone the dialog body scrolls and Cancel / Add server stay visible.
- Found and fixed during the UAT upgrade: re-running the idempotent schema script on an up-to-date database failed, because the 2.3.0 migration's data SQL named the `UserRole.Role` column that 2.11.0 removed (SQL Server compiles the whole batch even when the step is skipped). All raw migration SQL now runs through `EXEC`; the script was verified on the up-to-date UAT copy (no-op), an empty database (full create) and the 2.10.0 backup (upgrade). The first attempt stopped before any change; UAT was then upgraded normally.

## Release 2.11.0 — 20 Oct 2026 (configurable roles and rights; UAT list)

- `dotnet test tests/TioHub.Tests`: **100 passed, 0 failed**. New `AC31_RolesAndRights`: eight rights listed, the TIO Manager role locked with all of them; an engineer cannot open Roles & rights; a new role without rights lets its holder view a client but not create an environment or export; after ticking Edit and Export the same signed-in user can do both at once; removing a right from the TIO Manager role, deleting a built-in role and deleting a role still held are refused, an unused role is deleted; a product with a free-text owner is created, an engineer cannot delete it, a product with an installation is refused, the unused product (with module, microservice and version) is deleted; a server gets a named external technical owner with contact details, both kinds at once is refused, no owner still needs a coordinator. Updated for the new rules: roles are reported by name (`TIO Manager`), version evidence is optional on creation, version confirmation and copying (the history is still written).
- `tests/e2e`: **18 passed, 0 failed**. New journeys: Roles & rights (create a role, untick Edit, tick Change history, see the matrix, the TIO Manager's Administration right cannot be unticked); creating an environment from the R2 region page with client and region preselected. Updated: the Role list comes from the roles (built-in first).
- Upgrade path: the 2.11.0 schema script applied to a restored copy of the UAT database (8 users, 2 products) kept every user's role (2 TIO Manager, 6 Operation Engineer) and copied the product owner's name. Found and fixed while testing: the data steps of this migration failed to compile in the idempotent script (one batch per migration); they now run through `EXEC`.

## Release 2.10.0 — 20 Oct 2026 (copy a whole environment to another region)

- `dotnet test tests/TioHub.Tests`: **99 passed, 0 failed**. `AC03c_CloneAcrossRegions` extended: copying into the same region with the same name is refused; into R2, which already has Production, is a name conflict; into a new region R3 creates "Production" with the source criticality, the renamed server `cl-r3-app01` and installation `R3 Main`, with the server's microservice attached.
- `tests/e2e`: **16 passed, 0 failed**. New journey: from NTA R1 Production, "Copy to another region" opens on *a new environment* with every server and installation ticked, region R2 suggests the R1→R2 rename, the copy opens as the new environment in R2 with the renamed servers. The existing-environment journey now checks that choosing *an existing environment* clears the preselection.
- Found and fixed while testing: switching the dialog to *an existing environment* kept every server ticked from the whole-environment mode.

## Release 2.9.0 — 20 Oct 2026 (sub-clients, project teams, copy to another region)

- `dotnet test tests/TioHub.Tests`: **99 passed, 0 failed**. New `AC01b_SubClients`: a main client with two sub-clients; a sub-client of a sub-client, a duplicate team member, a team member without role and turning a main client with sub-clients into a sub-client are refused; each sub-client keeps its own regions, environments and servers, counted on the main client; the team keeps its order and roles; filters by main client, main only and sub only; an engineer edits the team; the main client cannot be archived while a sub-client is active. New `AC03c_CloneAcrossRegions`: R1 → R2 copy renames `cl-r1-app01` to `cl-r2-app01` and `R1 Main` to `R2 Main`, copies are Planned with specification and volumes but no provenance or versions, the hosted microservice is attached; same environment, another client, empty selection and versions without evidence are refused; a second copy clashes on names and saves nothing; with evidence the product version (with history) and microservice version are copied; copying only a server attaches it to the target's existing installation.
- Found and fixed: environments of an archived client were counted in the dashboard condition chart but not in the environment list it links to (`AC11_DashboardInsights` caught it once a test archived a client that still had an environment).
- `tests/e2e`: **15 passed, 0 failed**. New journeys: from DEMO-NTA, "+ Sub-client" with the main client preselected and country suggested, a project team member, the sub-client on the main client page and in the list; from NTA R1 Production, "Copy to another region" to R2 / Production with the R1→R2 rename suggested, preview of the new name, the copy opened in R2 as Planned.

## Release 2.8.0 — 20 Oct 2026 (projects hold their contracts)

- `dotnet test tests/TioHub.Tests`: **97 passed, 0 failed**. `AC20_ContractsAndSla` reworked: a contract without a project, or with another client's project, is refused; the contract takes its client and covered products (PSOP) from the project and the product filter finds it; moving it to another client's project is refused; the project page lists its three contracts with renewal state and SLA targets; the project list reports 3 contracts, 2 active, 2 needing renewal attention; a project with an Active contract cannot be archived; the CSV export has a Project column. `AC12` engineers create contracts on an existing project.
- `tests/e2e`: **13 passed, 0 failed**. Contracts journey rewritten: Projects & contracts page with renewal attention, contract register tab (project link, renewal due), open project HCP rollout, "+ Contract" with the project preselected and its client and products shown, SLA validation, save, covered products from the project, back on the project the new contract with "End date unknown" and its SLA target.
- Upgrade path: the 2.8.0 schema script applied to the end-to-end database at 2.7.0 (14 contracts without a project, 2 contract products) created 14 projects, linked every contract and kept the products.
- Found and fixed while testing: after saving a contract, the project page could show the previous contract list for up to 15 seconds (cached); saving now refreshes it.

## Release 2.7.0 — 20 Oct 2026 (deployed microservice version per server)

- `dotnet test tests/TioHub.Tests`: **97 passed, 0 failed**. `AC03b_MicroserviceDeployment` extended: a server created with Importer at 1.10.0 and PlateLookup with no recorded version shows both in its options; the microservice page reports 1.10.0 on that server and nothing on another; the server page changes it to 1.2.0; the installation page's "Choose microservices" keeps 1.2.0; a version of another microservice is refused and nothing changes.
- `tests/e2e`: **13 passed, 0 failed**. Microservices journey extended: two Importer versions added; on the new server the version defaults to the latest (2.2.0) and is set to 2.1.0; the installation view shows "· 2.1.0"; on the server page the Hosted microservices panel shows 2.1.0, is edited to 2.2.0 and shows it.

## Release 2.6.0 — 20 Oct 2026 (hosted microservices on the server form)

- `dotnet test tests/TioHub.Tests`: **97 passed, 0 failed**. `AC03b_MicroserviceDeployment` extended: a server created with two hosted microservices in one request appears with them on the installation's deployment view and in the server's options (pre-ticked); editing the server replaces its microservices; a selection for an installation of another environment refuses the whole request and no server is created.
- `tests/e2e`: **13 passed, 0 failed**. Microservices journey extended: from the environment page, add a server, tick a microservice of "PSOP Main" (installations are labelled groups, so two PSOP installations are unambiguous), save, and see it on the installation's deployment view.

## Release 2.46.0: Jira integration (A76), 3 November 2026

Actual runs on the final working tree, on the isolated `(localdb)\TioHubQALocalDB` instance, with the owner's approval for this run.

| Suite | Result |
|---|---|
| Backend, `dotnet test tests/TioHub.Tests` (real SQL Server) | **589 passed, 0 failed** |
| Playwright, main config (real API, Microsoft Edge) | **163 passed, 0 failed** |
| Playwright, access-control isolated | 9 passed |
| Playwright, access-roles isolated | 5 passed |
| Frontend, `vitest` | 82 passed |
| `tsc -b --noEmit` | Clean |

The Jira tests use a **fake Jira**. They are not evidence that a real site works: no run has reached a real Jira site.

Changes to existing tests:

- `Api_has_no_outbound_http_client_dependencies` became `Only_the_read_only_jira_client_makes_outbound_http_calls`, because A76 reverses the no-integration rule of AC-16. The Jira client is the only exception.
- `No_entity_has_a_password_secret_or_token_field` exempts `JiraAuth.Token`, an in-memory value whose `ToString` omits it.
- The schema readiness test lists the new migration.
- The case lifecycle journey clicks **Assign** with an exact name, because the new **Assignments** filter also matched.
- `gui-fixes.spec.ts`: the `api` helper now fetches `/me` when the antiforgery cookie is missing. **GUI-02 failed the same way on untouched commit 2ddbc77**, so this was an existing race in the test, not a regression.

The entry chunk grew past the 900 kB budget by 817 bytes. The budget is unchanged: the search palette now loads on first use, and the chunk is 896,571 bytes.

Not run: a real Jira site; scoped tokens through the real gateway; the upgrade script on a restored UAT backup; `Install`/`Upgrade` on IIS.

## Release 2.47.0: case statuses and Jira control (A77 to A80), 3 November 2026

Actual runs on the isolated `(localdb)\TioHubQALocalDB` instance, with the owner's approval for this run.

| Suite | Result |
|---|---|
| Backend, `dotnet test tests/TioHub.Tests` (real SQL Server) | **624 passed, 0 failed** |
| Playwright, main config (real API, Microsoft Edge) | 161 of 163 passed on the first run. The 2 failures expected old screen text; the specs were updated |
| Playwright, the affected specs after those updates, with 3 new tests | 17 passed |
| Playwright, access-control isolated | 9 passed |
| Playwright, access-roles isolated | 5 passed |
| Frontend, `vitest` | 82 passed |
| `tsc -b --noEmit` | Clean |

The whole main Playwright config was not run again after the spec updates; no application code changed between those runs.

Defects these runs found, both fixed:

- `01-schema.sql` failed on upgrade with `Invalid column name 'StatusCode'`, because the migration used a column added in the same batch.
- Assigning someone to a case, moving it away and assigning them back within a minute failed on a duplicate notification.

The Jira tests use a **fake Jira**, and browser checks of the mapping and synced-case screens use intercepted, fictional data. They are not evidence that a real site works.

Not run: a real Jira site; the upgrade on a restored UAT backup; `Install`/`Upgrade` on IIS; `DataProtection:KeysFolder` on IIS or a network share.

## Release 2.49.0: Jira users, classification and space contracts (A82 to A84), 4 November 2026

Actual runs on the isolated `(localdb)\TioHubQALocalDB` instance, with the owner's approval.

| Suite | Result |
|---|---|
| Backend, first full run (real SQL Server) | 662 of 664 passed. One real defect and one out-of-date migration list, both fixed |
| Backend, Jira and schema tests after the fixes | 62 passed |
| Backend, full run inside the package build | **664 passed, 0 failed** |
| Playwright, main config (real API, Microsoft Edge) | 156 of 158 passed. One selector in an updated test; one browser closed mid-test |
| Playwright, those two spec files after the fixes | `stage3-reporting` passed; all 9 of `jira-integration` passed |
| Playwright, new contract test | 1 passed |
| Frontend, `vitest` | 81 passed |
| `tsc -b --noEmit` | Clean |

The whole main Playwright config was not run again after those test updates. No application code changed between that run and the build except what the runs above cover.

Defect these runs found, fixed:

- Linking a contract to a space's open cases recorded the event but did not save the contract on the cases, because a no-tracking subquery made the whole query untracked.

The Jira tests use a **fake Jira**, and browser checks of the Jira users and space contract screens use intercepted, fictional data. They are not evidence that a real site works.

The conversion of existing Vitronic team members in `JiraUserClassification` found no such rows in these runs, so it has not been exercised with data.

Not run: a real Jira site; the upgrade on a restored UAT backup; `Install`/`Upgrade` on IIS; Jira Service Management internal notes on a real site.

## Release 2.49.1: data-protection keys and reassigning a space (A84, A85), 4 November 2026

Actual runs on the isolated `(localdb)\TioHubQALocalDB` instance, with the owner's approval.

| Suite | Result |
|---|---|
| Playwright, main config (real API, Microsoft Edge) | **160 passed, 0 failed** |
| Backend, full run inside the package build | **668 passed, 0 failed** |
| Frontend, `vitest` | 81 passed |
| `tsc -b --noEmit` | Clean |

The browser check of the Reassign dialog uses intercepted, fictional data.

Not run: the key folder and the changed `Install-TioHub.ps1` and `Upgrade-TioHub.ps1` on IIS; a real Jira site; the upgrade on a restored UAT backup.

## Release 2.50.0: Jira priority and type, case sync, timeline (A86), 4 November 2026

Actual runs on the isolated `(localdb)\\TioHubQALocalDB` instance, with the owner's approval.

| Suite | Result |
|---|---|
| Backend, first full run (real SQL Server) | 671 of 672 passed. The failure was a wrong test: its "viewer" account holds the Operation Engineer role, and Jira was off |
| Backend, the corrected tests | 3 passed |
| Backend, full run inside the package build | **673 passed, 0 failed** |
| Playwright, main config (real API, Microsoft Edge) | 162 of 163 passed |
| Playwright, `reporting-builder` rerun | 5 passed |
| Frontend, `vitest` | 81 passed |
| `tsc -b --noEmit` | Clean |

The Playwright failure, in `reporting-builder.spec.ts`, expected a PDF download and received the Excel one. It is in report exports, which this release did not change, and it passed when rerun, so it is recorded as an unstable test. It was not investigated further. The whole main config was not run again.

The Jira tests use a **fake Jira**, and browser checks of the mapping and Sync screens use intercepted, fictional data.

Not run: a real Jira site, including its priority and issue type names; the upgrade on a restored UAT backup; `Install`/`Upgrade` on IIS.

## Release 2.50.1: notification scan and upgrade trial, 4 November 2026

The 2.50.0 script was applied to restored copies of two real backups on a new database each, with no errors and unchanged case, contract and first response counts. Two existing Vitronic team members converted to users with no sign-in. The package then started against one copy, with Jira off, and answered ready. That trial found the defect below, also present in the deployed 2.49.1.

Defect, fixed: a commitment description longer than 500 characters overflowed `notify.Notification.Body`, so each notification scan failed as a whole.

| Suite | Result |
|---|---|
| Backend, notification tests with the new test (real SQL Server) | 4 passed |
| Backend, full run inside the package build | **674 passed, 0 failed** |

Playwright was not run for this release: the change is in the backend only.

Not run: `Install`/`Upgrade` on IIS; signing in and using the screens on a restored copy; Jira synchronization on a restored copy.

## Release 2.50.2: long Jira text (A87), 4 November 2026

Actual runs on the isolated `(localdb)\TioHubQALocalDB` instance and a restored copy of real data, with the owner's standing approval.

| Check | Result |
|---|---|
| Backend, long-text, schema and failure-reason tests (real SQL Server) | 5 passed |
| `01-schema.sql` on the restored copy | No errors; seven columns unlimited; case and comment counts unchanged |
| 2.50.1 package on the restored copy, about a minute | Ready, no errors in the log; the long notification text is saved shortened |
| Backend, full run inside the package build | **675 passed, 0 failed** |

Playwright was not run for this release: the change is in the backend and the database only.

The 2.50.0 and 2.50.1 packages name source commits `1366d88` and `3b4bdda`. Those were rebuilt before being pushed, to leave out another agent's file, and are `798ba26` and `90e797e` on `main`, with otherwise identical content. Local tags `package-2.50.0` and `package-2.50.1` keep the original commits.

Not run: `Install`/`Upgrade` on IIS; a synchronization with the long-text fix against a real Jira site.

## Release 2.51.0: Jira default, case columns, simpler contacts (A88, A89), 4 November 2026

Actual runs on the isolated `(localdb)\\TioHubQALocalDB` instance, with the owner's standing approval.

| Suite | Result |
|---|---|
| Playwright, main config (real API, Microsoft Edge) | 161 of 164 passed; the 3 failures expected the old table layout, and the specs were updated |
| Playwright, `jira-integration` and `ux-remediation` after the updates, with one new test | 32 passed |
| Backend, full run before the contact change | 676 passed, 0 failed |
| Backend, full run inside the package build | **677 passed, 0 failed** |
| Frontend, `vitest` | 81 passed |

The whole main Playwright config was not run again after those updates.

Not run: `Install`/`Upgrade` on IIS.

## Release 2.51.1: SLA results of Jira cases and open items (A90), 4 November 2026

Actual runs on the isolated `(localdb)\TioHubQALocalDB` instance and a restored copy of real data, with the owner's standing approval.

Resolution SLA of the 302 contract-linked cases on the restored copy, after `JiraResolutionTime`:

| State | Before | After |
|---|---|---|
| Breached | 302 | 40 |
| Met | 0 | 6 |
| Not applicable, opened before the contract | 0 | 256 |

| Suite | Result |
|---|---|
| Playwright, main config (real API, Microsoft Edge) | **165 passed, 0 failed** |
| Backend, full run inside the package build | **683 passed, 0 failed** |

The earlier unstable PDF download check in `reporting-builder.spec.ts` read the previous export row before the new one appeared; it now waits for the new row.

All 5,144 comments on the restored copy have no visibility value, so that data does not show whether Jira Service Management internal notes are detected on the real site.

Not run: `Install`/`Upgrade` on IIS; a synchronization against the real Jira site with these changes.

## Release 2.51.2: corrections from testing 2.51.0 (A91), 4 November 2026

Actual runs on the isolated `(localdb)\TioHubQALocalDB` instance with the owner's standing approval, from a copy of the working tree, because another session's browser run was using this checkout's build output. Every database was a throwaway one.

| Suite | Result |
|---|---|
| Backend, full run | **706 passed, 0 failed** |
| Playwright, main config (real API, Microsoft Edge) | 171 of 173 passed. One failure was Edge not starting and one a test pinned to the old row-count wording. After updating that test, both spec files were run again: `stage3-reporting` passed in full and `gui-fixes` 22 of 22 |
| Playwright, `usability-corrections` (new) | 8 passed, inside the main run |
| Playwright, access-control isolated config | 13 passed |
| Frontend, `tsc` and `vitest` | No type errors; 85 passed |
| `has-pending-model-changes` | None |
| OpenAPI document | Compared with a fresh one from the API: no difference, so not regenerated |

The whole main Playwright config was not run again after that test update; the application code did not change in between, except the SLA sweep, which the backend run covers. The outline bell icon came last: `notifications-redesign` passed with its final size and `usability-corrections` and `frame-smoke` with the icon before its size change; `tsc` and `vitest` were not run again after the size change.

Not run: the deployed site or its data, so CS-1016 itself was not rechecked; a restored copy with 2.51.2; `Install`/`Upgrade` on IIS; a synchronization against the real Jira site.

## Release 2.51.3: commitments recorded after the fact (A91), 4 November 2026

Actual runs with the owner's standing approval, on the isolated `(localdb)\TioHubQALocalDB` instance and a restored copy of real data on `NB01994\MSSQLSERVER22`. Package built from a clean worktree of commit `800838b`.

| Suite | Result |
|---|---|
| Backend, full run inside the package build | **707 passed, 0 failed** |
| Playwright, main config (real API, Microsoft Edge), final code | **174 passed, 0 failed** |
| Frontend, `tsc` and `vitest` | No type errors; 85 passed |
| `01-schema.sql` on the restored copy | No errors |
| Package on the restored copy, Production mode, Jira off, about 7 minutes | Ready; home page answers; no errors in the log; backfill processed 280 cases, 0 failed |

Restored copy `TioHub_UAT_From2510_A91`, from `TioHub_before_2.51.0_20261104-1730.bak`, 295 cases, all from Jira. It is left in place.

| Figure | Before | After |
|---|---|---|
| Open cases, dashboard status | New 34 (31 New, 3 Waiting for customer in the report builder) | New 31, Waiting for customer 3, the same in every view |
| Open-case age, average and oldest, days | 0 and 0 by hub creation | 97 and 296 by opening |
| Cases opened in November | 295 by hub creation | 2 by opening; the rest in January to October |
| Cases closed in November | 228 | 1; the rest in the months Jira closed them |
| Cases closed before their hub creation | 0 | 228, which would have given negative ages on the hub basis |
| Resolution SLA of the 262 contract-linked cases | Breached 260, pending 2 | Met 37, breached 223, pending 2 |
| Overdue open cases | 50 | 50 |
| Unmeasured cases holding a due date | 0 | 0, so clearing old due dates was not exercised on this data |

The resolution change comes from A90, not A91. CS-1016 opened on 18 January 2026 under CT-1001, which started on 15 October 2025. It is measured, and its January deadlines and breaches are correct.

No contract-linked case has a first response, so all 262 show response breached. The 4 hub-user mappings were made after the comments were imported, and under A83 that needs an administrator's recalculation. On this data it would give 52 cases a first response: 7 met and 45 still breached. The other 210 have no reply from a mapped person; 30 unmapped authors wrote 2,030 of the 2,117 comments.

Not run: signing in and using the screens on the restored copy, because that needs real credentials; `Install`/`Upgrade` on IIS; a synchronization against the real Jira site; the deployed site.

## Releases 2.51.4 to 2.53.0, 5 November 2026

Actual runs with the owner's standing approval, on the isolated `(localdb)\TioHubQALocalDB` instance and restored copies on `NB01994\MSSQLSERVER22`. Packages were built from clean worktrees.

| Suite | Result |
|---|---|
| 2.51.4 package build, backend | **711 passed, 0 failed** (commit `6c458da`) |
| 2.51.4 Playwright, main config | **176 passed, 0 failed** |
| 2.52.0 backend, full run | **715 passed, 0 failed** |
| 2.52.0 Playwright, main config | 174 of 176 passed; 2 failures were test data missing the new `contracts` field, corrected and passing in the 2.53.0 runs |
| 2.53.0 package build, backend | **715 passed, 0 failed** (commit `00ac35e`) |
| 2.53.0 Playwright, main config | 168 of 177 passed before test updates; all 9 failures expected the old word. After the updates, the 6 affected spec files passed in full (96 tests) |
| 2.53.0 Playwright, access-control isolated config | 13 passed, after the rights catalog was regenerated |
| 2.53.0 Playwright, `role-matrix`, `granular-rights`, `resource-permissions`, `access-control-real-api`, regenerated catalog | 13 passed |
| Frontend, `tsc` and `vitest` | No type errors; 91 passed |

`01-schema.sql` of 2.52.0 ran on restored copy `TioHub_UAT_A93_11051209` from `TioHub_before_2.51.3_20261105-0927.bak`, twice, with no errors. The application then started in Production mode with Jira off, with no errors in its log. Of 295 tickets, 262 stayed on CT-1001, because its dates cover them all, and both spaces kept it as their link. So moving a ticket to or from a contract by date was exercised by the tests, not by this data. Resolution SLA changed from 260 breached and 2 pending to 224 breached, 37 met and 1 pending, the effect of 2.51.1's correction reaching this copy. The 2.53.0 package then started on the same copy with no errors, and its bundle holds the new text.

Not run: the whole main Playwright config again after the test updates, as only test text changed; `Install`/`Upgrade` on IIS; a synchronization against the real Jira site; signing in on a restored copy.

## Release 2.53.1: clearer user dialog, 5 November 2026

Actual runs from a copy of the working tree on the isolated `(localdb)\TioHubQALocalDB` instance. Only the user dialog, the data scope list and their styles changed.

| Suite | Result |
|---|---|
| Playwright, `usability-corrections` (with a new test of the dialog) and `access-control-real-api` | **14 passed, 0 failed** |
| Playwright, access-control isolated config | **13 passed, 0 failed** |
| Frontend, `tsc` and `vitest` | No type errors; 91 passed |

Not run: the full backend and main Playwright suites, since only these screens changed, and no 2.53.1 package has been built. Checked by eye on one screenshot of a new user, with the fictional data.

## Release 2.54.1, 5 November 2026

Actual runs on the isolated `(localdb)\TioHubQALocalDB` instance and a restored copy of real data, with the owner's standing approval.

| Suite | Result |
|---|---|
| Backend, full run inside the package build | **724 passed, 0 failed** (commit `2aae75d`) |
| Frontend, `tsc` and `vitest`, inside the package build | No type errors; 248 passed, including the check of every page against the rights |
| Playwright, main config (real API, Microsoft Edge) | 185 passed and 1 failed on the first run, because of a wrong locator in a new test. After correcting it, `release-2-54.spec.ts` passed 8 of 8. The full config was not run again |
| Playwright, access-control isolated config | **13 passed, 0 failed** |

The page check was tried with a dummy route: it failed on that route until the route was removed.

`database/01-schema.sql` on restored copy `TioHub_UAT_A93_11051209`: the right went to the 3 roles holding `Cases:View`, including the one custom role. A second run changed nothing. The application started on that copy with no errors in the log.

Not run: the screens on a restored copy with real sign-in; `Install`/`Upgrade` on IIS; a synchronization against the real Jira site.

## Release 2.54.0, 5 November 2026

Actual runs on the isolated `(localdb)\TioHubQALocalDB` instance and a restored copy of real data, with the owner's standing approval.

| Suite | Result |
|---|---|
| Backend, full run inside the package build | **722 passed, 0 failed** (commit `30aefc7`) |
| Playwright, main config (real API, Microsoft Edge) | **185 passed, 0 failed** |
| Playwright, access-control isolated config | **13 passed, 0 failed** |
| Frontend, `tsc` and `vitest` | No type errors; 93 passed |

The application on restored copy `TioHub_UAT_A93_11051209`, Production mode with Jira off: 26 tickets took the priority already read from Jira, leaving every ticket's priority matching Jira (2 Critical, 21 High, 269 Normal, 3 Low), with no errors in the log. Resolution SLA totals of the 262 contract-linked tickets stayed at 224 breached, 37 met and 1 pending; individual tickets were not compared. Overdue open tickets stayed at 51.

The rename in 2.53.0 changed the value that switches on the list of related records when deleting a ticket. An audit of every change in that commit found no other code value affected; a browser test now covers it.

Not run: the screens on a restored copy with real sign-in; `Install`/`Upgrade` on IIS; a synchronization against the real Jira site.

