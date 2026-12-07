# TIO Operations Hub 2.74.0

Prepared 7 December 2026. Minor release of 2.73.0.

- **Keycloak sign-in (A131).** A new sign-in mode `Auth:Mode=Keycloak` works the way VITIP.ONE does: the browser signs in at the organization's Keycloak realm with the public client `tio-hub` (authorization code + PKCE), keeps the tokens in memory only and sends them as Bearer tokens; the API validates issuer, audience, lifetime, signature and client.
  - The hub account name is `Auth:Keycloak:AccountPrefix` + the Keycloak user name, so existing domain accounts keep their records when the prefix matches (for example `VITRONIC\`).
  - Access comes from Keycloak roles (client roles `TioHub.Admin` / `TioHub.User`, and realm roles when enabled), mapped to hub roles under **Administration → Keycloak role mappings**. A signed-in user without a mapped role sees *No access*.
  - The owner account `TioAdmin` keeps its password for emergencies at `/login/owner`. Every other password sign-in, first-time setup and password reset is off in this mode.
  - Display name and e-mail come from the token for new users; later sign-ins never overwrite a name or e-mail an administrator set.
  - Files, images, previews and exports are fetched with the token.

**Deployment is safe without switching.** The package keeps the configured mode (`Forms` or `Windows`). Keycloak is used only after `Auth__Mode=Keycloak` and the `Auth__Keycloak__*` settings are set and the site is restarted; see `docs/OPERATIONS.md` (IIS step "Keycloak", settings table, and the rollback row). Before switching: create the client `tio-hub` in the realm from `docs/keycloak/tio-hub-client.json` with the production redirect URIs, publish Keycloak under `/keycloak` on the hub site (IIS URL Rewrite + ARR), give people the client roles, decide the account prefix, and create the role mappings while signed in as `TioAdmin`.

**Database impact.** None. No migration and no schema change; the 2.73.0 schema script remains current.

**Rights, configuration and seed data.** No new right, lookup or seed data; access uses the existing role mappings. New settings `Auth__Keycloak__Authority`, `MetadataAddress`, `ClientId`, `Audience`, `AccountPrefix`, `IncludeRealmRoles`, `SilentSso` (documented in `docs/OPERATIONS.md`). `GET /env.js` now tells the browser which sign-in mode to use.

**Known issues and risks.** Changing the account prefix after the first sign-ins creates new accounts. If the realm does not send a first name, people show with their last name only until the Keycloak LDAP mapper is fixed or an administrator edits the name. The owner password cannot be reset from the hub in Keycloak mode (recovery steps in the operations guide).

**Validation.** See `docs/TEST-RESULTS.md`; verify `BUILD-INFO.txt` and the companion SHA-256 before distribution.
