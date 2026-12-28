# TIO Operations Hub 2.74.9

Prepared 28 December 2026. Patch release of 2.74.8.

- **Sign-in without the certificate warning (A139, owner request).** Browsers refused the hub's background call to Keycloak because of its self-signed certificate, and the hub stopped at "The user interface could not start: Failed to fetch". The hub now serves the realm's sign-in under its own address and passes it to Keycloak, accepting only the pinned certificate. Users no longer open the Keycloak address first.
- Only the sign-in of the configured realm is reachable this way. Keycloak's admin and account consoles and other realms are not.

**Deployment.** Replace the application files. No settings change: `Auth:Keycloak:RelayThroughHub` is shipped as `true`. The hub server must reach `https://172.30.16.61` (it already does, to check tokens). Nothing changes on Keycloak. No database change.

**Database impact.** None. The 2.73.0 schema script remains current (apply it first if the server is still before 2.73.0).

**Rights, configuration and seed data.** No right, lookup or seed data. One new application setting, `Auth__Keycloak__RelayThroughHub`.

**Known issues and risks.** Temporary, until Keycloak has a certificate browsers trust; then set `Auth__Keycloak__RelayThroughHub=false` and restart the site. Passwords typed at sign-in pass through the hub server (encrypted on both legs, never stored or logged by the hub). People signed in to another Keycloak application sign in to the hub separately. IIS logs may hold sign-in query strings.

**Rollback.** Set `Auth__Keycloak__RelayThroughHub=false`, or put back 2.74.8; users then need the browser's *Proceed* step again.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
