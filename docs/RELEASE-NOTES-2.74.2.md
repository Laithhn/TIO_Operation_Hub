# TIO Operations Hub 2.74.2

Prepared 7 December 2026. Patch release of 2.74.1.

- **Owner Log out in Keycloak mode (A133).** In Keycloak mode, *Log out* from the account menu during the TioAdmin emergency session only moved the page to `/login`; the owner session stayed valid on the server until the browser was closed. *Log out* now ends the hub session and returns to the owner page. Sign-out for Keycloak users is unchanged.

**Deployment.** Replace the application files as for 2.74.1 and keep the current settings. No database change.

**Configuration note.** On the production hub `Auth__Keycloak__AccountPrefix` must stay **empty**: hub accounts are plain user names (for example `lmh`). A prefix creates duplicate accounts (see `docs/OPERATIONS.md`).

**Database impact.** None. The 2.73.0 schema script remains current.

**Rights, configuration and seed data.** None added.

**Known issues and risks.** None new. The Keycloak certificate pin (A132) must be updated when Keycloak's certificate is renewed (current one expires 20 May 2027).

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
