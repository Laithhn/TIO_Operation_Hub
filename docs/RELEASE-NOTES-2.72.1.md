# TIO Operations Hub 2.72.1

Prepared 26 November 2026. Patch release of 2.72.0, including all committed Claude interface changes already integrated into `main`.

- **Table headers align with their columns again.** The VITIP.ONE styling bridge preserves table layout for the hub's legacy `grid` tables and the Actions cells. This fixes uneven header and body columns, including Payment terms on the Financial dashboard.
- Includes the VITIP.ONE interface and System Administrator role from 2.72.0. See `RELEASE-NOTES-2.72.0.md` for those changes and deployment prerequisites.
- Collects Claude's `AUTHENTICATION-MODERNIZATION-PLAN.md` from the remote proposal branch. It remains a proposal for owner and IT security review; no SSO or MFA implementation is included.
- The release builder uses a supported Node installation on PATH when an older `.tools/node` copy is present, while still requiring Node 24.15 or later.

**Database impact.** No new schema or data migration compared with 2.72.0. When upgrading from an earlier version, the included cumulative `database/01-schema.sql` still requires DBA review and application before deployment. In particular, `SystemAdministratorRole` (A127) creates the immutable all-access role, converts other all-rights roles to explicit current grants, and moves TioAdmin under System Administrator. Review role membership after that upgrade and retain the pre-upgrade backup. Production startup migrations must remain disabled.

**Rights, configuration and seed data.** No additions in this patch; existing access checks and defaults apply. No API endpoint changes.

**Known issues and risks.** Existing framework migration limits remain in `docs/framework-migration/KNOWN_ISSUES.md`, including the larger initial script download and phone navigation limitations. Building requires Node.js 24.15 or later. Package creation does not deploy the application or apply production database changes.

**Validation.** TypeScript and Vite production build, framework pin check, 326 frontend unit tests, 147 selected database-free .NET tests and 25 intercepted-HTTP browser tests passed. Two browser tests were updated for the server-provided menu and collapsed phone footer. SQL-backed tests and real-API browser tests were explicitly skipped at the owner's request. Existing map chunk-size and build deprecation/analyzer warnings remain. See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
