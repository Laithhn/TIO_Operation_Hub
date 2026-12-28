# TIO Operations Hub 2.75.0

Prepared 28 December 2026. Minor release after 2.74.9.

- **Add a vendor from the dropdown (A140, owner request).** The *Vendor / provider* list of an inventory item, and the vendor list of the hardware import, end with *Add new vendor*. Typing a name that is not in the list offers to add it; the saved vendor is selected and the rest of the form is kept. Only the name is needed; contact details are optional.
- **Vendors are easier to find.** *Vendors and providers* is also a page under Administration -> Configuration -> Inventory. It stays under Inventory -> Settings.
- **Inventory currencies are fixed (A140, owner request).** *Currencies* is no longer a configuration list. Inventory cost and price use the same built-in list as contracts and payments, and the server accepts any three-letter ISO code. A code recorded earlier that does not fit stays valid on its record until it is changed.

**Deployment.** Replace the application files. No settings change and no database change. A server still before 2.74.9 also receives the sign-in relay of 2.74.9 (A139); see `docs/RELEASE-NOTES-2.74.9.md`.

**Database impact.** None. The 2.73.0 schema script remains current (apply it first if the server is still before 2.73.0). Existing `Currency` reference values stay in the database, unused.

**Rights, configuration and seed data.** No new right. Adding a vendor now needs any one of `Inventory:Create`, `Inventory:Maintain` or `InventorySettings:Maintain`; editing or deactivating one still needs `InventorySettings:Maintain`. The Currencies configuration list and its seeded defaults are removed.

**Known issues and risks.** People who record or edit inventory items can now add vendors; this default is for the owner to confirm. Anyone who linked to the old Currencies configuration page should use the item form instead.

**Rollback.** Put back 2.74.9. Its inventory form offers only the currencies of the former configuration list; items saved with another currency keep it.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
