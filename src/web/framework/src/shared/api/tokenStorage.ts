/**
 * In-memory-only access token holder (OWASP: never persist tokens in
 * localStorage/sessionStorage - they are readable by any injected script).
 * Fed from authClient.ts (the Keycloak OIDC session, itself backed by
 * oidc-client-ts's own InMemoryWebStorage - see authClient.ts) rather than
 * holding a token of its own; this is the cache baseApi.ts's prepareHeaders
 * reads on every request. The refresh token is never handled here at all -
 * it lives inside the OIDC client's in-memory user store, and is only ever
 * used indirectly via authClient.signinSilent().
 *
 * Lives in shared/api (not a Redux slice) so both shared/api/baseApi.ts and
 * features/auth can read/write it without a cross-layer dependency - Redux
 * devtools would otherwise expose the token in the state tree.
 */
let accessToken: string | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null): void {
  accessToken = token
}
