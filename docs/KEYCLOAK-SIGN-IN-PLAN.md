# Keycloak sign-in plan (VITIP.ONE model)

Status: **Phase 0 done on the development Keycloak; Phases 1-3 built (A131), not yet released or tried with a real account; Phase 4 (rollout) open** (7 December 2026). Route chosen by the owner: the VITIP.ONE browser login
(Authorization Code + PKCE in the browser, Bearer tokens to the API), the same model as the ViTIP.One site on
`https://172.30.19.48:9443`. This replaces the server-side OIDC design in `AUTHENTICATION-MODERNIZATION-PLAN.md`
for the Keycloak case.

## 1. What we found

| Item | Finding |
|---|---|
| ViTIP.One on `:9443` | `AUTH_MODE=keycloak`, client `ViTIPOne`, realm `ViTIP`. Keycloak is reverse-proxied on the same origin at `/keycloak` (issuer `https://172.30.19.48:9443/keycloak/realms/ViTIP`). Browser does PKCE (S256), token call to `/protocol/openid-connect/token`, then `GET /api/v1/me` with a Bearer token (401 without one). |
| Keycloak `172.30.16.61` | Realm `ViTIP` with clients `ViTIPOne`, `its`, `psol`, `rrm`, `one-bff-admin`; LDAP user federation enabled; no external identity providers. `ViTIPOne` is public, standard flow + **direct access grants on**, redirect URIs are **localhost only** (developer instance). Issuer `https://172.30.16.61/realms/ViTIP`, so it is **not** the Keycloak behind `:9443`. |
| Hub today | Cookie session (`Auth:Mode` Forms / Windows / Development), antiforgery header `X-XSRF-TOKEN`, rights resolved per request by `UserResolver` from the hub's own users, roles and group mappings. Front end forces `VITE_AUTH_MODE=mock` (decision D-M1) and feeds the framework a `staticSession` from `GET /me`. |
| Framework | `createKeycloakAuthClient` (oidc-client-ts): tokens in memory only, state in `sessionStorage`, silent renew, `/auth/callback` and `/silent-callback.html` routes. Runtime `window.__ENV__.AUTH_MODE` overrides the build-time value, so **one package can run in either mode**. |

## 2. Target design

```
Browser (hub SPA + framework auth client)
  1. no session -> redirect to Keycloak /realms/ViTIP/.../auth (PKCE)
  2. LDAP user signs in on the Keycloak page (SSO with other VITIP.ONE apps)
  3. /auth/callback -> code exchanged for tokens (kept in memory)
  4. every /api/v1 call: Authorization: Bearer <access token>
Hub API (Auth:Mode = Keycloak)
  5. JwtBearer validates issuer, audience "tio-hub", signature (JWKS), lifetime
  6. UserResolver maps the token to a hub user (account name + groups) -> rights, scopes, menu, as today
```

Rights stay in the hub. Keycloak decides **who** the person is; the hub decides **what** they may do (unchanged
roles, rights, scopes, group mappings, owner account rules).

## 3. Work items

### Phase 0: Keycloak setup (needs owner approval: shared server)
- New **public** client `tio-hub` in realm `ViTIP` (own client, not `ViTIPOne`; SSO still works across clients).
  Standard flow + PKCE S256 only; direct access grants **off**; implicit off.
- Redirect URIs: `<hub>/auth/callback`, `<hub>/silent-callback.html`; post-logout `<hub>/login`; web origins = hub origin
  (exact, never `/*`).
- Mappers: audience mapper adding `tio-hub` to the access token; `groups` claim (group membership mapper, names
  without path) fed from an LDAP group mapper; `preferred_username` (already default).
- Token lifetimes: access token 5 min, SSO idle aligned with `Auth:SessionMinutes` (480).
- Dev/test on `172.30.16.61`; production in the Keycloak the VITIP.ONE team runs for live sites (to confirm).

**Done on the development Keycloak (7 December 2026, owner's request).** Client `tio-hub` imported into realm
`ViTIP` on `https://172.30.16.61` from [`keycloak/tio-hub-client.json`](keycloak/tio-hub-client.json) (re-import the
same file elsewhere, with that site's addresses). Nothing else on the server was changed.
- Public client, standard flow only (direct access grants, implicit, service accounts, device and CIBA off),
  PKCE S256 required, access token 5 minutes, front-channel logout on, full scope off.
- Redirect URIs: `/auth/callback` and `/silent-callback.html` on `http://localhost:5173`, `:5174`, `:5175`, `:5200`
  and `http://127.0.0.1:5174`, `:5175` (the dev servers in `.claude/launch.json` and the local UAT copy);
  post-logout `/login` on the same origins; web origins are those six origins exactly.
- Client roles `TioHub.Admin` and `TioHub.User` (added after decision 4); the default `roles` scope puts them in
  `resource_access.tio-hub.roles`.
- Dedicated mappers: `tio-hub audience` (adds `tio-hub` to the access token) and `groups` (group names without path,
  in access, ID and userinfo tokens).
- LDAP federation was only read: Active Directory, username `sAMAccountName`, a group mapper already imports AD groups,
  so `preferred_username` is the bare account name (for example `lhamdan`) and `groups` carries AD group names.
- Checked: Keycloak shows its sign-in page for `tio-hub` with a listed redirect URI and refuses an unlisted one
  ("Invalid parameter: redirect_uri"). No token has been issued yet: no user has signed in through the client.
- Still to do: the same client in the production Keycloak behind `:9443/keycloak` with the live hub's HTTPS addresses
  (decision 2), and the `/keycloak` reverse proxy on the hub's IIS (decision 6).

### Phase 1: API accepts Keycloak tokens
- Package `Microsoft.AspNetCore.Authentication.JwtBearer` (first-party, matches the .NET version).
- `Auth:Mode = Keycloak` in `Program.cs`: `AddJwtBearer` with `Authority`, `Audience`, `RequireHttpsMetadata`,
  `NameClaimType = preferred_username`, clock skew 1 min. Options class `Auth:Keycloak` (Authority, Audience, ClientId,
  AccountPrefix, GroupsClaim). Fail start-up when the authority is missing or not HTTPS outside Development.
- `UserResolver`: account name = `AccountPrefix + preferred_username` (for example `VITRONIC\lhamdan`, so existing
  Windows-mode users keep their rows); the principal's "groups" for mapping are the token's roles
  (`resource_access.tio-hub.roles`, plus realm roles from `realm_access.roles`); provisioning on first sign-in follows
  the Windows rules (only with a role mapping or bootstrap administrator). Deactivated users are still refused on the next
  request, even with a valid token.
- Antiforgery: not required for Bearer requests (no ambient credential); keep it for any cookie route. No cookie
  authentication scheme is registered in Keycloak mode.
- `GET /auth/config` reports `mode: "Keycloak"`; Forms-only endpoints (password change, setup code, owner claim code)
  return 404 in Keycloak mode.
- `/env.js` serves `AUTH_MODE=keycloak`, `KEYCLOAK_AUTHORITY`, `KEYCLOAK_CLIENT_ID`, redirect URIs from configuration
  (no secrets: public client). CSP `connect-src` (and `frame-src` if silent SSO is used) gets the Keycloak origin.

### Phase 2: Front end uses the framework login
- Remove the forced `VITE_AUTH_MODE='mock'` define; mock stays the default only for dev/test via `/env.js`.
- In Keycloak mode, `FrameworkApp` mounts `AppProviders` **without** `staticSession` around the auth bootstrap, then still
  loads the hub's `GET /me` for rights and menu (the framework's `/me` contract vs. the hub's: adapter in
  `app/session.ts`).
- `api.ts`: add `Authorization: Bearer` from the framework's token storage, renew once on 401 (framework mutex), only then
  redirect to sign-in; drop `X-XSRF-TOKEN` in Keycloak mode.
- **Downloads and images** that use plain links today break without a cookie. Switch them to fetch + blob:
  `AttachmentPreview` (download and image preview), payments export (`Dashboards.tsx`), inventory exports
  (`InventoryInsights.tsx`), Jira runs CSV (`ClientJira.tsx`), report export download (`reporting/shared.tsx`), and any
  `window.open` of an API URL. One shared `downloadFile(url, name)` helper.
- `/login` page: in Keycloak mode shows a single "Sign in" button (automatic redirect) and keeps `returnUrl`.
- Sign-out: framework logout (Keycloak end-session) replaces `HubSignOutBridge`'s `/auth/logout` call.

### Phase 3: Tests and documentation
- .NET: token validation (issuer, audience, expiry, signature) with a locally signed test key; account mapping; groups
  to rights; deactivated user refused; antiforgery skipped for Bearer only; Forms endpoints hidden.
- Vitest: Bearer header, 401 renew then redirect, blob downloads.
- Playwright: Keycloak mode against a test token issuer (no real Keycloak in CI); one manual run against `172.30.16.61`.
- `docs/DECISIONS.md` (new A-number), `docs/API.md` (`/auth/config` mode), `docs/OPERATIONS.md` (settings, Keycloak client
  checklist, rollback = set `Auth:Mode` back to Forms/Windows).

### Phase 4: Rollout
- No database schema change expected (account names reused). If prefix mapping differs from stored names, a reviewed
  one-off rename script, run only with approval.
- Pilot on the local UAT copy, then live by configuration switch; rollback is a configuration change.

## 4. Rights, configuration and seed data
- No new right: sign-in is not a feature behind a right; existing rights decide access after sign-in.
- New settings are deployment configuration (`Auth:Keycloak:*`), not database settings, because they are needed before
  anyone is signed in.
- No new seed data.

## 5. Owner decisions (answered 7 December 2026)
1. **Client:** the hub's own client `tio-hub` (not `ViTIPOne`).
2. **Production Keycloak:** the live VITIP.ONE Keycloak behind `https://172.30.19.48:9443/keycloak` (realm `ViTIP`).
   Import `keycloak/tio-hub-client.json` there with the live hub's HTTPS addresses; its administrators (or the owner) do it.
3. **Account names:** domain prefix + `preferred_username` (for example `VITRONIC\lhamdan`), matching Windows-mode
   accounts. The exact prefix is the setting `Auth:Keycloak:AccountPrefix`, confirmed at deployment.
4. **Access, same as VITIP.ONE:** Keycloak **roles** in the token decide access; the hub turns them into rights (as
   `one-app`'s `GET /me` turns roles into AAP rights). Client roles `TioHub.Admin` and `TioHub.User` exist on `tio-hub`
   (more can be added); Keycloak administrators assign them to users or AD groups. In the hub each Keycloak role is
   mapped to a hub role through the existing group-mapping screen (mapping name = role name), so hub roles keep deciding
   rights and scopes. The `groups` claim stays in the token but is not used for access.
5. **Break-glass:** keep a password sign-in for the reserved owner account `TioAdmin` only (A125), for when Keycloak is
   down. In Keycloak mode this is a hidden page with its own cookie session and antiforgery; every other account must use
   Keycloak.
6. **Keycloak address, same as VITIP.ONE:** served under the hub's own origin at `/keycloak` (IIS reverse proxy with
   ARR/URL Rewrite to the Keycloak server), so CSP needs no extra origin and there is no CORS. Keycloak must then run with
   `KC_HTTP_RELATIVE_PATH=/keycloak` and proxy headers (`KC_PROXY_HEADERS=xforwarded`) so its issuer is
   `https://<hub>/keycloak/realms/ViTIP`, as on `:9443`. Development calls `172.30.16.61` directly (localhost dev
   servers; its certificate must be trusted by the browser).

## 6. Risks
- Tokens in the browser can be stolen by injected script until they expire (5 min access token; strict CSP stays).
- Every download link must be converted; a missed one fails with 401 (covered by a test that greps for `href` to `/api/`).
- Shared Keycloak changes affect other VITIP.ONE apps; only add, never edit, their clients.
- Not reported upstream yet: the ViTIP.One site exposes `VAIA_USERNAME`/`VAIA_PASSWORD` in `/env.js`, and
  `ViTIPOne` on `172.30.16.61` has direct access grants on and a `/*` web origin.

## 7. Estimate
Phase 0: 0.5 day (with Keycloak admin). Phase 1: 2 days. Phase 2: 3 days. Phase 3: 2 days. Phase 4: 0.5 day plus pilot.
