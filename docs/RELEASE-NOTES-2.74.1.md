# TIO Operations Hub 2.74.1

Prepared 7 December 2026. Patch release of 2.74.0.

- **Pinned Keycloak certificate (A132).** New setting `Auth__Keycloak__CertificateThumbprint`: the SHA-256 fingerprint of the Keycloak server's TLS certificate. When the hub server fetches the realm's signing keys it accepts a self-signed certificate, or one that does not name the address, only if it is exactly that certificate. Needed for the production Keycloak `https://172.30.16.61` (self-signed `CN=keycloak`, valid until 20 May 2027). Unlike `AllowUntrustedCertificate` (Development only), this setting is allowed in production.

**Deployment.** Replace the application files as for 2.74.0. No database change. Sign-in stays as configured (`Forms`) until `Auth__Mode=Keycloak` is set; see `docs/OPERATIONS.md`.

**Database impact.** None. The 2.73.0 schema script remains current.

**Rights, configuration and seed data.** No new right, lookup or seed data. One new setting, `Auth__Keycloak__CertificateThumbprint`.

**Known issues and risks.** When Keycloak's certificate is renewed the fingerprint must be updated the same day, or Keycloak sign-in is refused (set `Auth__Mode=Forms` to recover). Users' browsers show a warning for the self-signed certificate: each user opens the Keycloak address once and accepts it before the first sign-in, otherwise the sign-in page cannot reach Keycloak.

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
