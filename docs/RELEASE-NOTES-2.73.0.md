# TIO Operations Hub 2.73.0

Prepared 7 December 2026. Minor release of 2.72.2.

- **IT inventory and asset management (A130).** A new *Inventory* section records hardware, software and licences, cloud hosting and other IT services in one register, with vendors, cost and price per currency, purchasing and beneficiary departments, technical and renewal owners, and documents.
  - Hardware is held by one person at a time (a hub user or a typed name); assign, reassign and return keep the history and the condition on return. Statuses include *Lost or stolen*; laptops have a setup checklist (EXO migration, Office 365, MFA).
  - Licences track purchased seats, unnamed seats in use and named assignments; an assignment beyond the purchased seats is refused.
  - Renewals: the renewal owner and technical owner are reminded 90, 60, 30, 15, 7, 1 and 0 days before the renewal date, or before the cancellation-notice deadline when a notice period is recorded (setting `Inventory.ReminderDays`). Renew records the previous and new term and cost.
  - Overview dashboard, Renewals board, 16 reports with audited Excel/CSV export, and an Excel import for laptop registers (preview first; serial numbers already recorded are skipped).

**Database impact.** New migration `ItInventory`: a new schema `itam` (items, vendors, assignments, renewals, beneficiaries, setup steps and the `itam.InventoryNumbers` sequence). No existing table changes. Apply the cumulative `database/01-schema.sql` (DBA review) **before** deploying the application files, and check the application identity can read and write the new `itam` schema. Production startup migrations stay disabled. Going back needs the database backup.

**Rights, configuration and seed data.** New rights `Inventory:*` (View, DetailsView, Create, Maintain, Coordinate, Renew, ArchiveRestore, FinancialView, HistoryView, attachments, Export) and `InventorySettings:View` / `:Maintain`. Only the built-in System Administrator role (and any role marked *Always holds every right*) receives them; **grant them to other roles under Administration → Roles** — roles such as TIO Manager store their rights explicitly since A127 and do not get them automatically. Cost and price are shown only with `Inventory:FinancialView`. Ten configuration lists (inventory types, categories, countries, branches, departments, currencies, criticality, environments, licence models, setup steps) and the setting `Inventory.ReminderDays` are added where missing; administrator changes are never overwritten. New endpoints under `/api/v1/inventory` (see `docs/API.md`).

**Known issues and risks.** Reminders appear in the hub's notifications only (no e-mail). Which roles get the inventory rights is an owner decision. As elsewhere in the hub, a list page stays highlighted in the side menu on its "New" page.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
