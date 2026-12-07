import { env } from '@vitip/web-framework/config';

/**
 * A131: Keycloak sign-in, the VITIP.ONE model. The page signs in at Keycloak through the framework's auth client (Authorization
 * Code + PKCE), keeps the access token in memory only (the framework's tokenStorage) and sends it as a Bearer token on every API call.
 * The hub's own GET /me still supplies rights and menu (decision D-M1's static session), so the framework never calls its own /me.
 *
 * The one cookie session left in this mode is the reserved owner account's break-glass sign-in (TioAdmin, /login/owner). A
 * sessionStorage flag (no token, only "this tab signed in as the owner") tells the page load not to go to Keycloak.
 *
 * The framework's API module (auth client, token storage) is loaded on first use: importing it eagerly would pull its store and map
 * helpers into every module that imports api.ts (and into node-environment unit tests).
 */
const framework = () => import('@vitip/web-framework/api');
let token: string | null = null;
/** The token for this page lifetime, mirrored into the framework's in-memory token storage (its own API calls read it there). */
function setToken(t: string | null) {
  token = t;
  void framework().then(m => m.setAccessToken(t));
}

export const keycloakMode = () => env.authMode === 'keycloak';
/** The break-glass page of Keycloak mode: the reserved owner account's password sign-in. */
export const OWNER_SIGN_IN = '/login/owner';
const OWNER_FLAG = 'tiohub-owner-session';
const CALLBACK = '/auth/callback';

let bearer = false;
/** True when API calls must carry the Keycloak access token (Keycloak mode, not the owner's cookie session). */
export const usesBearer = () => bearer;

export function markOwnerSession(on: boolean) {
  try { if (on) sessionStorage.setItem(OWNER_FLAG, '1'); else sessionStorage.removeItem(OWNER_FLAG); } catch { /* storage unavailable */ }
}
const ownerSession = () => { try { return sessionStorage.getItem(OWNER_FLAG) === '1'; } catch { return false; } };

/** Same-site relative paths only (no open redirect), never back into a sign-in or callback page. */
export const safeReturnPath = (v: string | null | undefined) =>
  v && v.startsWith('/') && !v.startsWith('//') && !v.startsWith('/login') && !v.startsWith(CALLBACK) ? v : '/';

const here = () => location.pathname + location.search + location.hash;

/** Sends the browser to Keycloak; it comes back to /auth/callback and then to returnTo. Never resolves in practice. */
export async function signInWithKeycloak(returnTo: string = here()) {
  bearer = false;
  setToken(null);
  await (await framework()).authClient.signinRedirect(safeReturnPath(returnTo));
}

export type Start = 'app' | 'sign-in-screens' | 'redirecting';

/**
 * Runs once before the first render. Outside Keycloak mode it changes nothing. In Keycloak mode it completes a returning sign-in
 * (/auth/callback), reuses a session of this page lifetime (or the SSO probe when enabled), or sends the browser to Keycloak.
 * `signInScreen` is true for the hub's own sign-in addresses (/login, /login/owner, /account/password).
 */
export async function startSession(signInScreen: boolean): Promise<Start> {
  if (!keycloakMode()) return signInScreen ? 'sign-in-screens' : 'app';
  const { authClient } = await framework();
  if (location.pathname === CALLBACK) {
    const { returnTo } = await authClient.signinRedirectCallback();
    const session = await authClient.getUser();
    if (!session) { await signInWithKeycloak(returnTo); return 'redirecting'; }
    setToken(session.accessToken);
    bearer = true;
    markOwnerSession(false);
    history.replaceState(null, '', safeReturnPath(returnTo));
    return 'app';
  }
  if (signInScreen) return 'sign-in-screens';
  if (ownerSession()) { // the owner's cookie session; a 401 sends it back to /login/owner
    routeLogoutToHub(authClient, async () => (await import('../api')).signOut());
    return 'app';
  }
  const session = (await authClient.getUser()) ?? (env.silentSso ? await authClient.trySilentSsoSignin() : null);
  if (!session) { await signInWithKeycloak(); return 'redirecting'; }
  setToken(session.accessToken);
  bearer = true;
  return 'app';
}

/**
 * A133: the framework's account menu "Log out" calls its auth client's signoutRedirect (a Keycloak sign-out) and then only moves to
 * /login. During the owner's cookie session there is no Keycloak session to end, so the hub session stayed open on the server.
 * Here the call ends the hub session instead (POST /auth/logout, then the owner page) and never resolves, so the framework's own
 * navigation does not run.
 */
export function routeLogoutToHub(client: { signoutRedirect(): Promise<void> }, endHubSession: () => Promise<void>) {
  client.signoutRedirect = async () => {
    await endHubSession();
    await new Promise<never>(() => { /* the page is leaving */ });
  };
}

/** Authorization header for API calls (empty outside Keycloak's Bearer session). */
export function authHeaders(): Record<string, string> {
  return bearer && token ? { Authorization: `Bearer ${token}` } : {};
}

let renewing: Promise<boolean> | null = null;
/**
 * One renewal for every request that met a 401 at the same time (Keycloak may rotate the refresh token, so two parallel renewals
 * would log the user out). Uses the refresh token held in memory; false when there is none or Keycloak refused it.
 */
export function renewToken(): Promise<boolean> {
  renewing ??= (async () => {
    try {
      const session = await (await framework()).authClient.signinSilent();
      setToken(session?.accessToken ?? null);
      return !!session;
    } catch {
      setToken(null);
      return false;
    } finally {
      setTimeout(() => { renewing = null; }, 0);
    }
  })();
  return renewing;
}

/** What a 401 leads to: renew the token once (then the caller retries), else sign in again at Keycloak or on the owner page. */
export async function afterUnauthorized(): Promise<'retry' | 'leaving'> {
  if (bearer) {
    if (await renewToken()) return 'retry';
    await signInWithKeycloak();
    return 'leaving';
  }
  location.assign(`${OWNER_SIGN_IN}?returnUrl=${encodeURIComponent(here())}`);
  return 'leaving';
}

/** Keycloak sign-out: ends the Keycloak session (RP-initiated logout) and comes back to /login. */
export async function signOutOfKeycloak() {
  bearer = false;
  setToken(null);
  await (await framework()).authClient.signoutRedirect();
}
