import {
  InMemoryWebStorage,
  UserManager,
  WebStorageStateStore,
  type User,
  type UserManagerSettings,
} from 'oidc-client-ts'
import { env } from '@/shared/config'

const DEFAULT_RETURN_TO = '/'

export interface AuthSession {
  accessToken: string
}

export interface AuthCallbackResult {
  /** The page the caller was on before being sent to sign in - see ProtectedRoute's `state.from`. */
  returnTo: string
}

/**
 * The narrow surface `baseApi`, `features/auth`, and `AuthCallbackRoute` depend on - never the raw
 * `UserManager` directly, so `AUTH_MODE=mock` (see env.ts) can swap in a same-shaped stub with no
 * Keycloak reachable at all. Two implementations exist below: `createKeycloakAuthClient` (real
 * OIDC Authorization Code + PKCE via oidc-client-ts) and `createMockAuthClient` (dev/e2e/CI).
 */
export interface AuthClient {
  /** The current session, if one exists and its access token has not expired. */
  getUser(): Promise<AuthSession | null>
  /**
   * Boot-only SSO probe: a hidden `prompt=none` iframe against the realm's authorize endpoint,
   * landing on the static /silent-callback.html (never the React app - see its `UserManager`
   * setting below). Resolves a session when the Keycloak SSO cookie is still alive, `null` on ANY
   * failure (login_required, timeout, blocked third-party cookies, a CSP block) - callers fall
   * through to `signinRedirect`, exactly the pre-V2.6.0 behavior. Never throws. Only called from
   * `useAuthBootstrap`, not from `baseApi`'s 401 seam - see `signinSilent` below.
   */
  trySilentSsoSignin(): Promise<AuthSession | null>
  /** Starts the sign-in flow. For Keycloak this navigates the browser away and never resolves. */
  signinRedirect(returnTo: string): Promise<void>
  /** Completes the sign-in flow after returning from the identity provider. */
  signinRedirectCallback(): Promise<AuthCallbackResult>
  /**
   * Renews the session using the refresh token, without a redirect or iframe. Only works within
   * the current page lifetime - the refresh token lives in memory and is lost on reload, so a
   * rejection here must fall through to a full `signinRedirect`, not be treated as unexpected.
   */
  signinSilent(): Promise<AuthSession | null>
  /** Ends the session, including at the identity provider (RP-initiated logout). */
  signoutRedirect(): Promise<void>
}

// Exported (rather than kept module-private) so authClient.test.ts can unit-test these two pure
// helpers directly - they're only reachable in production through the Keycloak client's own
// oidc-client-ts UserManager internals (readReturnTo runs inside signinRedirectCallback(), which
// calls into browser-only OIDC callback processing that rejects in jsdom; toSession's non-null
// arm needs a User sitting in the UserManager's private in-memory store, unreachable through the
// public AuthClient surface), so a mock-mode test can't exercise every arm indirectly.
export function toSession(user: User | null): AuthSession | null {
  return user && !user.expired ? { accessToken: user.access_token } : null
}

export function readReturnTo(user: User): string {
  const state = user.state as { returnTo?: string } | null
  return state?.returnTo ?? DEFAULT_RETURN_TO
}

// The real Keycloak redirect flow only runs against a live realm - unit-testing it here would
// mean re-mocking oidc-client-ts's UserManager internals rather than this app's own logic. Its
// shape is verified indirectly (AuthClient conformance, the config passed to UserManager) and its
// actual behavior is exercised manually against real Keycloak - see the plan's verification steps.
/* v8 ignore start */

/**
 * Dev only: static OIDC metadata instead of a .well-known discovery fetch, with every
 * backend-channel endpoint (token exchange/refresh, JWKS, userinfo, revocation) rewritten to go
 * through the Vite dev server's `/__keycloak` proxy (vite.config.ts) rather than straight to the
 * realm. Two reasons, both learned the hard way against the lab realm's self-signed no-SAN
 * certificate: (1) Chrome rejects background fetch()es to such a host even with the cert in the
 * OS trust store (top-level navigations get the interstitial "proceed" bypass; fetch() does not,
 * reliably), so browser->realm XHR is exactly the class of call that must not exist in dev; the
 * Node proxy does that TLS instead, with validation relaxed. (2) Skipping discovery means
 * signinRedirect() needs no network at all before the top-level navigation - the only OIDC step
 * that always worked. Keycloak's endpoint layout is fixed per realm, so deriving these from the
 * authority URL is safe. `issuer` stays the real authority - it must match the `iss` claim in
 * tokens the realm mints. Production builds return undefined and use discovery as normal (a real
 * deployment must have a properly-issued certificate anyway).
 */
function buildDevMetadata(): UserManagerSettings['metadata'] {
  if (!import.meta.env.DEV) return undefined
  const authority = env.keycloakAuthority.replace(/\/$/, '')
  const realmPath = new URL(authority).pathname
  const proxied = `${window.location.origin}/__keycloak${realmPath}`
  return {
    issuer: authority,
    // Top-level navigations - the browser goes to the realm directly (interstitial-bypassable,
    // and Keycloak's login page/session cookies must live on the realm's own origin).
    authorization_endpoint: `${authority}/protocol/openid-connect/auth`,
    end_session_endpoint: `${authority}/protocol/openid-connect/logout`,
    // Background fetch()es - through the dev-server proxy.
    token_endpoint: `${proxied}/protocol/openid-connect/token`,
    jwks_uri: `${proxied}/protocol/openid-connect/certs`,
    userinfo_endpoint: `${proxied}/protocol/openid-connect/userinfo`,
    revocation_endpoint: `${proxied}/protocol/openid-connect/revoke`,
  }
}

function createKeycloakAuthClient(): AuthClient {
  const userManager = new UserManager({
    authority: env.keycloakAuthority,
    metadata: buildDevMetadata(),
    client_id: env.keycloakClientId,
    redirect_uri: env.keycloakRedirectUri,
    post_logout_redirect_uri: env.keycloakPostLogoutRedirectUri,
    response_type: 'code',
    scope: 'openid profile email',
    // Must be explicit: oidc-client-ts defaults this to `redirect_uri` when unset, which means
    // signinSilent() (see below) would load the *entire React app* into the hidden iframe on
    // every renewal attempt with no in-memory refresh token - booting a second app instance that
    // runs AuthCallbackRoute and never notifies the parent, wasting the full request timeout.
    // /silent-callback.html is a static file (see public/) that does nothing but postMessage the
    // result back - see trySilentSsoSignin below for the boot-time SSO probe that actually uses
    // this path, and CLAUDE.md's Auth section for why the redirect-only design was reversed.
    silent_redirect_uri: `${new URL(env.keycloakRedirectUri, window.location.origin).origin}/silent-callback.html`,
    // Bounds the code exchange that follows a successful silent hop.
    requestTimeoutInSeconds: 10,
    // Off, deliberately: the background timer would race baseApi's mutex-guarded 401 seam over
    // the same refresh token - Keycloak realms commonly rotate refresh tokens on renewal, so
    // whichever request lost that race would get an invalidated token and log the user out
    // mid-session. One renewal path only: the reactive 401 seam drives it (see baseApi.ts).
    automaticSilentRenew: false,
    // Off too: this is a *polling* iframe kept alive on every page for the life of the session, a
    // much larger commitment than trySilentSsoSignin's one-shot boot probe below.
    monitorSession: false,
    // Tokens are NEVER persisted (OWASP - see tokenStorage.ts) - in-memory only, lost on reload.
    userStore: new WebStorageStateStore({ store: new InMemoryWebStorage() }),
    // Must survive the full-page navigation to Keycloak and back, unlike the in-memory user
    // store above - holds only the transient PKCE code_verifier/state, never a token. See the
    // scoped eslint override for this file in eslint.config.js.
    stateStore: new WebStorageStateStore({ store: window.sessionStorage }),
  })

  return {
    async getUser() {
      return toSession(await userManager.getUser())
    },
    async trySilentSsoSignin() {
      // Never probe from inside a frame: if silent_redirect_uri were ever misconfigured back to a
      // route that boots this app, that instance would start its own probe - unbounded nesting.
      // Cheap, permanent guard against that whole class of bug.
      if (window.self !== window.top) return null
      try {
        // Per-call, not a UserManager setting - a setting would also rebound signinSilent() below.
        // login_required is the normal signed-out answer, not an error worth reportError-ing.
        return toSession(await userManager.signinSilent({ silentRequestTimeoutInSeconds: 3 }))
      } catch {
        return null
      }
    },
    async signinRedirect(returnTo) {
      await userManager.signinRedirect({ state: { returnTo } })
    },
    async signinRedirectCallback() {
      const user = await userManager.signinRedirectCallback()
      return { returnTo: readReturnTo(user) }
    },
    async signinSilent() {
      try {
        // Explicitly refresh-token-only: without this guard, oidc-client-ts's signinSilent()
        // falls through to the iframe path (now that silent_redirect_uri is real) whenever no
        // refresh token exists - exactly the boot-time SSO probe trySilentSsoSignin owns above.
        // baseApi's 401 seam must stay a pure in-session renewal, never a frame.
        const user = await userManager.getUser()
        if (!user?.refresh_token) return null
        return toSession(await userManager.signinSilent())
      } catch {
        return null
      }
    },
    async signoutRedirect() {
      await userManager.signoutRedirect()
    },
  }
}
/* v8 ignore stop */

/**
 * Stands in for `createKeycloakAuthClient` under `AUTH_MODE=mock` - see env.ts's `authMode` doc
 * comment for why MSW can't do this instead. Skips the redirect entirely: `signinRedirect` signs
 * the caller in immediately, so `pnpm dev`/e2e/CI never need a reachable Keycloak. `session` is a
 * plain module-level variable, not sessionStorage/localStorage - it's naturally lost on a full
 * page reload, mirroring the real client's in-memory-only token lifetime.
 */
function createMockAuthClient(): AuthClient {
  let session: AuthSession | null = null
  let returnTo = DEFAULT_RETURN_TO

  return {
    getUser() {
      return Promise.resolve(session)
    },
    trySilentSsoSignin() {
      // No iframe in mock mode - same in-memory session as getUser()/signinSilent() below.
      return Promise.resolve(session)
    },
    signinRedirect(nextReturnTo) {
      returnTo = nextReturnTo
      session = { accessToken: 'mock-access-token' }
      return Promise.resolve()
    },
    signinRedirectCallback() {
      return Promise.resolve({ returnTo })
    },
    signinSilent() {
      return Promise.resolve(session)
    },
    signoutRedirect() {
      session = null
      returnTo = DEFAULT_RETURN_TO
      return Promise.resolve()
    },
  }
}

export const authClient: AuthClient =
  env.authMode === 'mock' ? createMockAuthClient() : createKeycloakAuthClient()
