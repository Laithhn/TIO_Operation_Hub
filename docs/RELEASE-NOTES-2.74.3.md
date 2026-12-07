# TIO Operations Hub 2.74.3

Prepared 7 December 2026. Patch release of 2.74.2.

- **Keycloak is the shipped sign-in (A134).** The package's `appsettings.json` now holds the production Keycloak settings: `Auth:Mode=Keycloak`, realm `https://172.30.16.61/realms/ViTIP`, client `tio-hub`, an empty account prefix and the certificate pin. Deploying the package needs no settings change.
  - `deploy/Install-TioHub.ps1` defaults to `-AuthMode Keycloak` (Forms and Windows remain available).
  - `deploy/Upgrade-TioHub.ps1` prints a note when the server's own `appsettings.Production.json` still overrides the sign-in mode.
  - Includes the 2.74.2 fix (owner *Log out* ends the hub session).

**Deployment.** Replace the application files. The `Auth` settings added by hand on the server for 2.74.1 can stay (they match) or be removed. If the server's `appsettings.Production.json` contains `"Mode": "Forms"`, remove that line, otherwise the server keeps Forms. A **test server or restored copy** started from this package must set `Auth__Mode=Forms`. No database change.

**Database impact.** None. The 2.73.0 schema script remains current.

**Rights, configuration and seed data.** None added; only the shipped default values changed.

**Known issues and risks.** The certificate pin is now part of the package: when Keycloak's certificate is renewed (current one expires 20 May 2027), ship a new package or set `Auth__Keycloak__CertificateThumbprint` on the server the same day.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
