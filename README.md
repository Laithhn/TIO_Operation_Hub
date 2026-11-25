# TIO Operations Hub

One dependable operational view of TIO's clients (with or without regions), their environments, application installations, supporting infrastructure, contracts and recorded SLA terms, cases, commitments, teams and data quality — built from the standalone BRD v1.0 (16 Oct 2026), MVP scope plus contracts (CLI-04, brought forward).

| Layer | Technology |
|---|---|
| Back end | C# / ASP.NET Core 10 minimal APIs, modular monolith (`src/TioHub.Api/Modules/*`), versioned REST `/api/v1`, OpenAPI at `/openapi/v1.json` |
| Database | SQL Server via EF Core 10 (migrations `InitialMvp`, `Contracts`; idempotent script `database/01-schema.sql`) |
| Front end | React 19 + TypeScript 6 + Vite 8 + TanStack Query on the **VITIP.ONE** framework (`@vitip/web-framework` 2.8.0, vendored in `src/web/framework`, Tailwind v4; A128), built into the API's `wwwroot`. Migration status: `docs/framework-migration/` |
| Tests | xUnit unit + SQL Server acceptance tests (`tests/TioHub.Tests`), Playwright browser journeys in Microsoft Edge (`tests/e2e`) |

The hub never calls vaults, client systems or messaging. It reads from Jira Cloud and never writes to it (A76, off by default); other Jira tickets are stored as manual references. SLA targets are recorded from contracts, and client cases linked to a contract are measured against them (response and resolution, A61). Four audience dashboards (A108) sit beside the Executive overview: Operational (what to act on today), SLA & Contracts (measured compliance and contract lifecycle), Management (trends and the project portfolio) and Project (the recorded project status with rule-based signals). The Reporting Center (A62) previews and exports reports as CSV or Excel, keeps an export history and runs scheduled reports inside the hub.

## Documents

| Document | Content |
|---|---|
| [docs/IMPLEMENTATION-PLAN.md](docs/IMPLEMENTATION-PLAN.md) | Plan, architecture, technology choices |
| [docs/REQUIREMENTS-COVERAGE.md](docs/REQUIREMENTS-COVERAGE.md) | All 105 BRD requirements with status and evidence |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Implementation assumptions and open business decisions |
| [docs/DESIGN-RULES.md](docs/DESIGN-RULES.md) | Design rules from the reference screenshot, tokens, components, visual comparison |
| [docs/API.md](docs/API.md) / [docs/openapi-v1.json](docs/openapi-v1.json) | API conventions and full OpenAPI document |
| [docs/OPERATIONS.md](docs/OPERATIONS.md) | Deployment (IIS + SQL Server), configuration, backup, restore, rollback |
| [docs/AUTHORIZATION-DISCOVERY.md](docs/AUTHORIZATION-DISCOVERY.md) | Existing authorization architecture, coverage gaps, and rollout risks |
| [docs/RIGHTS-ADMIN-GUIDE.md](docs/RIGHTS-ADMIN-GUIDE.md) | Users, roles and rights for administrators |
| [docs/RIGHTS-DEVELOPER-GUIDE.md](docs/RIGHTS-DEVELOPER-GUIDE.md) | Adding endpoints and rights |
| [docs/RIGHTS-MODEL-DESIGN.md](docs/RIGHTS-MODEL-DESIGN.md) | The rights model, old-to-new mapping, open owner decisions |
| [docs/RIGHTS-MODEL-UPGRADE.md](docs/RIGHTS-MODEL-UPGRADE.md) | Upgrade checks, procedure and rollback |
| [docs/RIGHTS-COVERAGE-MATRIX.md](docs/RIGHTS-COVERAGE-MATRIX.md) / [docs/RIGHTS-UI-COVERAGE.md](docs/RIGHTS-UI-COVERAGE.md) | Every right and API operation; every screen and control |
| [docs/RELEASE-NOTES-2.44.1.md](docs/RELEASE-NOTES-2.44.1.md) | Roles comparison matrix and 2.44.1 deployment notes |
| [docs/RELEASE-NOTES-2.45.0.md](docs/RELEASE-NOTES-2.45.0.md) | Scoped exceptions, scope-aware cascade, security corrections, upgrade |
| [docs/RELEASE-VALIDATION-2.45.0.md](docs/RELEASE-VALIDATION-2.45.0.md) | What was verified for 2.45.0 and what still must be |
| [docs/AUTHORIZATION-AUDIT-2.45.md](docs/AUTHORIZATION-AUDIT-2.45.md) | Endpoint audit findings and open items |
| [docs/JIRA_INTEGRATION_ARCHITECTURE.md](docs/JIRA_INTEGRATION_ARCHITECTURE.md) | Jira integration: architecture, data model, API use |
| [docs/JIRA_BUSINESS_LOGIC_MAPPING.md](docs/JIRA_BUSINESS_LOGIC_MAPPING.md) | What Jira may change on a case, SLA onboarding, open owner decisions |
| [docs/JIRA_UI_IMPLEMENTATION.md](docs/JIRA_UI_IMPLEMENTATION.md) | The eight screens and deviations from the approved mockups |
| [docs/JIRA_SYNC_OPERATIONS_GUIDE.md](docs/JIRA_SYNC_OPERATIONS_GUIDE.md) | First use, schedule, monitoring, rollback |
| [docs/JIRA_SECURITY_AND_DEPLOYMENT.md](docs/JIRA_SECURITY_AND_DEPLOYMENT.md) | Credentials, protections, deployment steps |
| [docs/TEST-RESULTS.md](docs/TEST-RESULTS.md) | Actual test results and known gaps |

## Run locally

Requirements: Windows, .NET SDK 10.0.4xx, SQL Server LocalDB, Node.js 24.15 or later (or the copy in `.tools/node`, which is git-ignored).

```bash
cd src/web && HUSKY=0 npm ci && npm run build   # HUSKY=0: see docs/framework-migration/KNOWN_ISSUES.md #3
```

```bash
dotnet run --project src/TioHub.Api --launch-profile http
```

Open http://localhost:5094. Development mode creates and migrates a LocalDB database and loads demo data. Two profiles exist (`Database:DevelopmentDataProfile`):

| Profile | Database (dev) | Content |
|---|---|---|
| `Portfolio` (dev default) | `TioHub_PortfolioDev` | Modelled on the Q2 2026 resource/load workbook: 15 client organizations in 11 countries (Dubai Police, Tahakom with 3 regions, SEWAR, Madar Dijla, Rwanda EV, NARSA, SAPOL, …), their projects, products, support scope, monthly delivery items as commitments, workbook remarks as cases, product teams and the coverage plan as handovers. **All people are fictional personas**; environments, versions, servers and outcomes are mocked. Source: `src/TioHub.Api/Data/PortfolioData.cs`. |
| `Fictional` (tests, e2e) | `TioHub_MvpDev` / per-test DB | DEMO-NTA (regional: R1 North, R2 Coast, plus a direct environment), DEMO-HCP (no regions) and DEMO-ONB (country unknown). |

**Real names (optional, local only).** Fill `displayName`/`email` in `.local/demo-people.json` (git-ignored, never packaged; each entry lists the persona's role) and restart — the names replace the personas on start-up (`Database:LocalPeopleFile`, Portfolio profile, Development only). Clearing a value does not restore the persona in an existing database; drop `TioHub_PortfolioDev` to reseed.

Development sign-in uses fictional accounts; switch user with the selector in the top bar:

| Account | Access (Portfolio profile / Fictional profile) |
|---|---|
| `DEV\manager` | TIO Manager (also administers users and settings) |
| `DEV\lead` | TIO Manager in the Fictional profile; Operation Engineer in Portfolio (`lead2`, `lead3` too) |
| `DEV\engineer`, `DEV\engineer2`, `DEV\viewer` | Operation Engineers |
| `DEV\admin` | TIO Manager |

These accounts hold the two built-in roles. Roles are configurable: see [docs/RIGHTS-ADMIN-GUIDE.md](docs/RIGHTS-ADMIN-GUIDE.md).

Development sign-in is refused at start-up in any environment other than Development and Testing.

Front-end hot reload (API running): `cd src/web && npm run dev` → http://localhost:5173.
On networks that block `registry.npmjs.org`, the committed `.npmrc` files use `registry.npmjs.com` (same official registry).

### Running Claude Code and Codex side by side

`AGENTS.md` is the shared engineering guide; `CLAUDE.md` imports it. Use a separate Git worktree/branch for each tool, and start each instance with `build/Start-Dev.ps1` so it gets its own database and ports. The instance name is part of the LocalDB name, so Claude and Codex can migrate their own copies independently.

Start the API in one PowerShell session. For Codex use:

```powershell
.\build\Start-Dev.ps1 -Instance Codex
```

For Claude, use `-Instance Claude -ApiPort 5194 -WebPort 5174`. Start each web client in another PowerShell session with the matching command plus `-Web`, such as `build/Start-Dev.ps1 -Instance Claude -ApiPort 5194 -WebPort 5174 -Web`; for Codex, use `build/Start-Dev.ps1 -Instance Codex -Web`. API tests create a unique database per test; Playwright creates a unique database per run. When the run ends it drops that database, and any left by earlier runs whose Playwright process has ended (crashed, stopped, or the server never started); set `TIOHUB_E2E_KEEP_DATABASE=1` to keep them for inspection. A `TIOHUB_E2E_DATABASE` override is never dropped. Set `TIOHUB_E2E_PORT` to a different value (for example `5196`) when running Playwright from both tools at once, and `TIOHUB_E2E_SQL` if using a test SQL Server instead of LocalDB.

Create production packages only from the intended Git commit with `build/Build-Release.ps1`; that script is the release source of truth and includes the matching API, built web client, migration script, deployment guide, and `BUILD-INFO.txt` with source commit and dirty-tree status. Review the version, commit, working-tree status and SHA-256 together before distributing the package. `CLAUDE.md` imports `AGENTS.md`, so contributor rules have one source of truth; product design and behavior decisions live in `docs/DECISIONS.md` and `docs/`.

## Tests

```bash
dotnet test tests/TioHub.Tests
```

Uses LocalDB by default; set `TIOHUB_TEST_SQL` to another SQL Server instance, and `TIOHUB_TEST_SQL_AUTH` (for example `User Id=sa;Password=…`) when that server needs a SQL login instead of Windows authentication (a Linux container). Browser journeys (start nothing else on port 5096):

```bash
cd tests/e2e && npm ci && npx playwright test
```

## Release package

```powershell
.\build\Build-Release.ps1
```

Produces `release\TioHub-<version>.zip` (API + UI, database scripts, docs, deployment template) and its SHA-256.

## Database changes

```bash
dotnet tool run dotnet-ef migrations add <Name> --project src/TioHub.Api --output-dir Data/Migrations
```

```bash
dotnet tool run dotnet-ef migrations script --idempotent --project src/TioHub.Api --output database/01-schema.sql
```

Then re-add the `SET QUOTED_IDENTIFIER ON …` header at the top of the script (see the current file).

## Repository layout

```
src/TioHub.Api        API: Common (errors, guards, CSV, paging), Data (DbContext, migrations, seeds), Security, Modules/*
src/web               React UI: framework/ (VITIP.ONE, vendored, never edited), src/app (framework composition: session, menu, footer), pages per module, ui + vt (legacy kit, removed at migration M8)
tests/TioHub.Tests    unit, acceptance (AC-01..AC-15), restore drill, performance smoke
tests/e2e             Playwright journeys in Microsoft Edge
database              01-schema.sql (idempotent), 02-app-login.sql (least privilege, append-only audit)
deploy                appsettings.Production.example.json
build                 Build-Release.ps1
docs                  plan, coverage, decisions, design, API, operations, test results
```
