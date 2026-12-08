# TIO Operations Hub 2.74.6

Prepared 8 December 2026. Patch release of 2.74.5.

- **Other beneficiary departments from a dropdown (A136, owner feedback).** On the inventory item form (*Serves and relates to*), the checklist of every department is replaced by an *Add another beneficiary department* dropdown of the configurable Department list (Administration -> Configuration); each chosen department shows as a chip that can be removed, as for other beneficiary customers. Stored data, reports and filters are unchanged.
- Includes 2.74.5 (calmer inventory screens) and 2.74.4.

**Deployment.** Replace the application files. No settings change. No database change.

**Database impact.** None. The 2.73.0 schema script remains current (apply it first if the server is still before 2.73.0).

**Rights, configuration and seed data.** None added.

**Known issues and risks.** None new. The inventory pages have no Playwright spec yet; checked by hand in the browser.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
