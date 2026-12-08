# TIO Operations Hub 2.74.4

Prepared 8 December 2026. Patch release of 2.74.3.

- **Roles from before the rights model can be deleted (A135).** Deleting a role such as ITD Manager failed with "Something went wrong on the server" even when nobody held it, because the retired `iam.AppRolePermission` table still pointed at it. Deleting a role now removes those unused rows with it.
- **People who last signed in before Keycloak can be edited (A135, owner decision).** Saving such a user failed with "This account's directory group snapshot is unavailable". In Keycloak mode they are now treated like an account that has not signed in yet: roles, data scope and exceptions can be changed at once, and their Keycloak roles apply from their next sign-in.
- Includes 2.74.3 (Keycloak is the shipped sign-in) and the 2.74.2 owner *Log out* fix.

**Deployment.** Replace the application files. No settings change. No database change.

**Database impact.** None. The 2.73.0 schema script remains current.

**Rights, configuration and seed data.** None added.

**Known issues and risks.** Until such a person signs in with Keycloak, the hub does not know their Keycloak roles, so checks made while editing them (data scope, role conflicts) see only the roles given in the hub, exactly as for a newly created account. The retired `iam.AppRolePermission` table stays in place; dropping it is a later migration.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
