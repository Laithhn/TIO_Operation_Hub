# IT Inventory & Asset Management — analysis and design (A130, built 7 Dec 2026)

Status: **proposal, awaiting owner approval.** Nothing in code, schema or seed data has changed yet.
Date: 7 Dec 2026. Baseline: `main` at d7cc8d4 (release 2.72.2).

## 1. What already exists and what we reuse

| Need | Existing piece | Reuse decision |
|---|---|---|
| Name "Inventory" | `Modules/Inventory` + `pages/Inventory.tsx` + SQL schema `inventory` = **client environment servers** (Asset, Component, Volume; menu *Clients → Environments → Assets & totals*, `/assets`) | Different concept (client-side infrastructure we operate, not what *we* own). **Do not extend it.** New module `Modules/ItInventory`, SQL schema `itam`, route `/inventory`, menu label **Inventory**. A cloud server in the new module may optionally *link* to an existing client `Asset` (future, not phase 2). |
| Rights | String rights catalog (`Security/RightsCatalog.cs` → `Resources`/`Features`), `EndpointRights.cs` table, generator `build/RightsManifest`, `rights.ts` route table, server-built menu (`MenuCatalog`) | New resource right group (see §6). AGENTS.md still describes the old `Right` enum — that text is stale; the catalog is authoritative. |
| Dropdowns | `admin.LookupValue` (ListName/Code/Label/SortOrder/IsRetired/Category) + `LookupService.CheckAsync/TypeAsync`, edited in Administration → Configuration | All inventory dropdowns are new `LookupLists`. Retire = deactivate. Codes are stored as strings (existing pattern, no FK); "in use" protection added for the new lists (§5). |
| Settings | `admin.AppSetting` + `SettingKeys` | `Inventory.ReminderDays` (default `90,60,30,15,7,1,0`), `Inventory.RefPrefix` (`INV`). |
| Audit | Automatic field-level audit in `HubDbContext.SaveChangesAsync` (old/new values, user, time) + change-history UI | Free: every inventory table is audited automatically; the detail page's *Activity* tab reads `audit.AuditEntry` filtered by entity (as tickets do). |
| Optimistic concurrency | `Entity.RowVersion` + ETag/If-Match on PUT | Same. |
| Attachments | `files.Attachment` + `AttachmentEndpoints.Types` + per-type access resolver, allowed extensions / size settings | Add record types `InventoryItem` and `InventoryRenewal`. |
| Notifications | `notify.Notification` + `NotificationScanner` (BackgroundService) with key-based dedup and auto-resolve | Add an inventory renewal pass: key `inventory-renewal:{itemId}:{yyyyMMdd expiry}:{threshold}`; resolved automatically when renewed/cancelled/retired/not renewing. **No e-mail exists in the hub** → in-app only (as the brief allows). |
| Export | `Common/Xlsx.cs`, `ExportLog`, Reporting Center library | Excel/CSV export of lists and reports, logged in `ExportLog`. |
| People | `iam.User` (hub users incl. non-login "Vitronic team members", A83) | Purchased by / business owner / technical owner / renewal owner / assigned employee = **hub User only** (owner decision, 7 Dec 2026). People without sign-in are added as non-login users (A83 *Vitronic team member* classification), so every owner can receive reminders and appears in the by-employee reports. |
| Departments | None. `teams.Team` = internal operational teams (also data scope) | New configurable list **Department** (seeded: Software Operations, Service Department, IT, Finance…). Technical owner may be a person *or* a Team. |
| Customers | `clients.Client` | Beneficiary customer = Client (optional), with free-text fallback for non-client customers. |
| Related application/project | `catalogue.Product`, `clients.Project` | Optional Product and/or Project link plus free text. |
| Countries | `Common/Countries.cs` (fixed list for clients) | New configurable list **InventoryCountry**, seeded UAE, Saudi Arabia, Jordan, Egypt, Other with labels identical to `Countries.All` so reports line up with client countries. |
| Branches, currencies, vendors | None | New configurable lists. Vendor needs contact fields → small `itam.Vendor` table (name, contact, email, phone, website, support portal, notes, active), managed in Inventory → Settings. |

## 2. Data model (schema `itam`, 7 tables)

**InventoryItem** (one row per record, all four types)
- Identity: `Ref` (`INV-000123`, sequence), `Name`, `Kind` (enum Hardware / Software / Cloud / Service — the built-in behaviour), `TypeCode` (lookup InventoryType, category = Kind), `CategoryCode` (lookup InventoryCategory, its `Category` holds the Kind it belongs to), `Description`, `VendorId?`, `Status` (enum, §4), `CriticalityCode?`, `Quantity` (default 1), `IsSerialized`.
- Dates: `PurchaseDate?`, `ActivationDate?`, `ExpirationDate?`.
- Location: `CountryCode?`, `BranchCode?`, `LocationDetails?`.
- Ownership (each a User id; no free-text names): purchased by, business owner, technical owner (User or Team), renewal owner, assigned employee (denormalised current holder for hardware); `PurchasingDepartmentCode?`, `BeneficiaryDepartmentCode?`, `BeneficiaryClientId?` / `BeneficiaryCustomerText?`, `ProductId?`, `ProjectId?`, `RelatedServiceText?`.
- Money: `Cost decimal(18,2)?`, `Price decimal(18,2)?`, `CurrencyCode?`, `BillingFrequency?` (enum OneTime / Monthly / Quarterly / SemiAnnual / Annual / Other).
- Renewal: `RenewalRequired`, `NextRenewalDate?`, `RenewalFrequency?` (same enum), `AutoRenew`, `RenewalStatus` (enum, §4), `RenewalNotes?`.
- Type-specific fields as **nullable columns on the same table** (≈30 columns) rather than three 1:1 detail tables: hardware (manufacturer, model, serial, asset tag, specs, CPU, RAM, storage, OS, condition, warranty expiry, assignment date), software (publisher, license model, edition, subscription ref, purchased seats, admin portal URL), cloud (provider service type, account ref, server name, hostname, vCPU, RAM, storage, public/private IP, region/DC, environment, backup status, monitoring status, portal URL, support ref), service (service ref, contract ref, service URL, support contact). *Why:* one query/one form/one audit stream, no joins for the list, and the brief asks for the simplest model. The DTO groups them per kind.
- Standard: `RowVersion`, created/modified by/at (existing `Entity`), `ArchivedAt/ById/Reason`.
- Unique filtered indexes: `SerialNumber` and `AssetTag` where not null and not archived. Indexes on Kind+Status, NextRenewalDate, ExpirationDate, Country, Branch, BeneficiaryDepartment, TechnicalOwner, RenewalOwner, VendorId.

**InventoryAssignment** — ItemId, UserId, AssignedAt, AssignedById, ReturnedAt?, ReturnedById?, ConditionOnReturn?, Notes. Hardware: at most one open row (filtered unique index on ItemId where ReturnedAt null and item is serialized — enforced in code + index). Software: open rows ≤ purchased seats (checked in a serializable transaction / app lock on the item). Available seats = purchased − open assignments, or purchased − a manual *assigned seats* figure when individual users are not tracked.

**InventoryBeneficiary** — ItemId, DepartmentCode? / ClientId? (one of them), for shared assets with several beneficiaries. The single "beneficiary department/customer" on the item stays the primary one.

**InventoryRenewal** — ItemId, RenewedAt, RenewedById, previous start/expiry/next renewal/cost/price/currency, new start/expiry/next renewal/cost/price, notes. Attachments hang off it.

**Vendor** — §1.

Not built (per brief): financial transactions, invoices, payments, cost allocation, per-type modules, org hierarchy, branch-scoped access.

## 3. Rules

- Cost/price ≥ 0; currency and billing frequency required when either is entered; empty price stays NULL and displays "—" (never 0). Quantity-based records: amounts are the record total (UI hint under the fields).
- Required by kind: Hardware → category, status; serialized hardware needs serial *or* asset tag. Software → license model, seats ≥ 1 for per-user/per-device. Cloud → provider/vendor, environment. Renewal required → expiration or next renewal date, renewal owner.
- Status per kind (UI offers only these; server validates): Hardware Planned, Ordered, Available, Assigned, Under maintenance, Retired, Disposed; Software Planned, Ordered, Active, Suspended, Expired, Cancelled; Cloud Planned, Ordered, Active, Under maintenance, Suspended, Expired, Retired, Cancelled; Service Active, Suspended, Expired, Cancelled. Assign sets hardware to Assigned; Return sets it to Available (unless Under maintenance chosen).
- Renewal status is independent of operational status. The scanner only *displays* Expired/Overdue as a derived state; it never changes the operational status. (Proposed: renewal status `Upcoming` and `Expired` are derived from dates; `Pending renewal`, `Renewed`, `Not renewing`, `Cancelled` are set by people.)
- Renew: one transaction — writes InventoryRenewal with old values, updates the item's dates/cost/price, sets renewal status Renewed (back to derived Upcoming once inside the next window), old reminders resolve because the expiry date in the key changes.
- Cost overview: monthly equivalent = Monthly ×1, Quarterly ÷3, Semi-annual ÷6, Annual ÷12; annual = ×12, ×4, ×2, ×1; One-time and Other excluded from recurring totals; always grouped by currency.
- Lookup values referenced by any inventory record cannot be deleted (only retired) — check added to the existing Configuration delete endpoint for the inventory lists.
- No secrets: URL fields are checked by the existing link guard; free-text fields reuse the existing credential guard (`Guards.cs`) that rejects password/key-like text.

## 4. API (prefix `/api/v1/inventory`)

| Route | Purpose |
|---|---|
| `GET /items` | Paged list: q, kind, type, category, status, country, branch, vendor, department, beneficiary client, technical/renewal owner, assigned user, renewal window, archived; sort; `format=xlsx|csv` export |
| `GET /items/{id}` · `POST /items` · `PUT /items/{id}` (If-Match) | Detail / create / edit |
| `POST /items/{id}/status` · `/archive` · `/restore` | Status change with optional note; archive with reason |
| `GET /items/{id}/assignments` · `POST …/assign` · `POST …/return` · `POST …/reassign` | Assignment history and actions |
| `GET/POST/DELETE /items/{id}/beneficiaries` | Shared beneficiaries |
| `POST /items/{id}/renew` · `GET /items/{id}/renewals` | Renew + history |
| `GET /items/{id}/activity` | Audit timeline (needs HistoryView) |
| `GET /renewals` | Buckets: expired, overdue, ≤7, ≤30, ≤60, ≤90, completed; filters; export |
| `GET /overview` | KPIs, cost by currency, charts, filters |
| `GET /reports/{key}` | The 15 reports (register, by type/country/branch/department/employee/customer/technical owner/vendor, unassigned hardware, warranty expiry, licence utilisation, upcoming renewals, expired, renewal history); xlsx/csv |
| `GET/POST/PUT /vendors` | Vendor list (settings) |

Attachments use the existing `/attachments?recordType=InventoryItem&recordId=…`.

## 5. UI

Top-level menu **Inventory**: Overview · All inventory · Hardware · Software & licences · Cloud infrastructure · Other IT services · Renewals · Reports · Settings (Settings = Vendors + links to the inventory lists in Administration → Configuration, shown only with the settings right). Type pages are the same list with a fixed `kind` filter. Built with the existing kit (`FilterBar`, data table with column chooser, `SelectSearch`, record view tabs, charts from `ui/charts.tsx`). Form sections as in the brief, fields shown by kind / renewal required / serialized. Detail tabs: Overview (incl. cost & price), Technical details, Ownership & assignment, Renewals, Documents, Activity.

## 6. Rights (new resource group "Inventory", module "Inventory")

| Right | Purpose |
|---|---|
| `Inventory:View` | See the module, lists, detail, overview, renewals page |
| `Inventory:Create` · `Inventory:Maintain` | Create · edit (incl. status, location, beneficiaries) |
| `Inventory:ArchiveRestore` | Archive / restore |
| `Inventory:Coordinate` | Manage assignments (assign/reassign/return) |
| `Inventory:Renew` (new action) | Renew, set renewal status |
| `Inventory:Export` | Exports and reports download |
| `Inventory:HistoryView` | Activity tab |
| `Inventory:AttachmentsView/Upload/DeleteOwn/Delete` | Documents (standard attachment actions) |
| `Inventory:FinancialView` (new action) | See cost & price (lists, detail, overview cost section, exports). Without it the fields are omitted server-side. |
| `InventorySettings:Maintain` (feature, needs `Platform:Administration`? — **no**, proposed needs only `Inventory:View`) | Vendors and inventory lists |

No client/branch scoping (brief: no branch authorization). The resource is **not** in `ScopedRights.Eligible`.
Default grants (proposed): all-rights roles get everything automatically; **no other role** receives any inventory right by the migration — the administrator grants it in Administration → Roles. Engineer default: none (the Operation Engineer default excludes the module).

## 7. Seed data (`ReferenceData.cs`, idempotent, only-if-list-empty)

InventoryType (4, one per kind) · InventoryCategory (the ~30 categories in the brief, category = kind) · InventoryCountry (5) · Branch (UAE Branch, KSA Branch, Jordan Branch, Egypt Branch, Head Office, Remote, Other) · Currency (AED, SAR, USD, EUR, GBP, JOD, EGP) · Department (Software Operations, Service Department, IT, Finance, Other) · Criticality (Low, Medium, High, Critical) · CloudEnvironment (Production, UAT, Development, Testing, Disaster Recovery, Other) · LicenseModel (7) · settings `Inventory.ReminderDays`, `Inventory.RefPrefix`. Billing frequency, status and renewal status stay enums (they drive calculations), shown with labels. Demo records (the 6 scenarios) in `DevelopmentData.cs` only.

## 8. Delivery (one release, built in phases, each phase compiling and tested)

| Phase | Content | Schema |
|---|---|---|
| 2 Core | Tables, migration `ItInventory`, `01-schema.sql`, lookups/seed, rights, CRUD, list, form, detail, vendors, attachments | yes |
| 3 Assignments | assign/return/reassign, seat counting, history | (same migration) |
| 4 Renewals | renew, history, renewals page, scanner pass, indicators | — |
| 5 Overview & reports | KPIs, cost by currency, charts, 15 reports, export | — |
| 6 Tests | unit (cost normalisation, seats, statuses, reminder thresholds, dedup), API/authorization (allow/deny per right, financial field hiding), SQL suite on the isolated QA instance, Playwright spec for the six scenarios, migration validated on empty DB + restored UAT copy + re-run | — |

Docs: `docs/DECISIONS.md` A130, `docs/API.md`, `RIGHTS-UI-COVERAGE.md`, regenerated `RIGHTS-COVERAGE-MATRIX.md`, `OPERATIONS.md` (schema script), release notes.

## 9. Impact and risks

- Additive only: new schema, new menu entry, new lookup lists, new rights. Existing servers/assets module untouched. One new pass in `NotificationScanner`.
- Entry bundle is at the 902–903 kB budget: all inventory pages must be lazy-loaded chunks (they will be).
- Release needs `database/01-schema.sql` run before deployment.
- Not built/verified: e-mail reminders (no mail infrastructure), real-world data volumes.

## 10. Owner decisions (answered 7 Dec 2026)

1. **People** — **decided 7 Dec 2026: hub users only.** Non-login users are created for laptop holders who don't sign in.
2. **Departments** — **decided:** new configurable *Department* list, not Teams.
3. **Cost/price** — **decided:** separate `Inventory:FinancialView` right.
4. **Default grants** — **decided:** only all-rights roles; administrators grant the rest.
5. **Countries** — **decided:** configurable list seeded with the 5 countries.

## 11. As built: changes after the design (7 Dec 2026)

- **Holder:** a hub user *or* a free-text name (owner, after the laptop register sample); decision 1 above is superseded. A database check allows exactly one of the two.
- **Setup checklist:** a configuration list *Hardware setup steps* (EXO migration, Office 365, MFA); a laptop records which steps are done.
- **Lost or stolen:** a hardware status; the last holder is kept in the notes.
- **Import:** `/inventory/import` reads a laptop register (.xlsx): finds the header row, maps columns (first/last name, initial, subsidiary, model, processor, memory, disk, OS, serial, deployment date, remarks, setup-step columns), matches the initial to a hub account, reads "AE-Iraq" as the AE branch in Iraq, and maps remarks (New, Stolen, Not received). Preview first; existing serial numbers are skipped; one transaction.
- **Cloud contracts:** a cancellation notice period (`NoticeDays`) moves the action date earlier (the cloud proposal sample needs notice 90 days before the end); cloud items also record service type, account reference, server name, hostname, vCPU, public and private IP, hosting region, environment, backup and monitoring status.
- **Countries** use ISO codes; references are fixed `INV-` numbers; the Service categories start with *Internet lines* and *Mobile lines and SIMs*.
- **Reports:** 16 (the 15 in the brief plus hardware setup status).
