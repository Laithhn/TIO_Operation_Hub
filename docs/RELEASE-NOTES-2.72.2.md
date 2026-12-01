# TIO Operations Hub 2.72.2

Prepared 1 December 2026. Patch release of 2.72.1.

- **The Client Map background loads again (A129).** The hub's `Referrer-Policy` header changes from `same-origin` to `strict-origin-when-cross-origin` (the browsers' default). Requests to other sites, such as the map tile server, now carry the hub's origin (scheme and host) but never a page path, query or record id. OpenStreetMap's public tile servers refuse tile requests without a `Referer` and return "Access blocked" images, which is what the Client Map showed on 2.72.1.
- Includes everything in 2.72.1 and 2.72.0; see `RELEASE-NOTES-2.72.1.md` and `RELEASE-NOTES-2.72.0.md` for those changes and deployment prerequisites.

**Database impact.** No new schema or data migration compared with 2.72.1. When upgrading from a version before 2.72.0, the cumulative `database/01-schema.sql` still needs DBA review and application before deployment (A127 `SystemAdministratorRole`). Production startup migrations stay disabled.

**Rights, configuration and seed data.** None added. No API endpoint changes. `App:MapTileUrl` is unchanged (default OpenStreetMap).

**Known issues and risks.** External hosts the page loads from (the tile server) learn the hub's host name. OpenStreetMap's public tile service is not meant for heavy or commercial use and can still block a site; pointing `App:MapTileUrl` at a site or licensed tile server remains the recommended set-up. The block could not be reproduced from the build machine (OpenStreetMap served it tiles with or without a Referer), so the fix is confirmed against OpenStreetMap's published policy, not against the affected site. Existing framework migration limits remain in `docs/framework-migration/KNOWN_ISSUES.md`.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
