import { useEffect, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { setCurrentUser, clearCurrentUser, setProfileError, useAuthStatus } from '@/entities/user'
import { setPermissions, clearPermissions } from '@/entities/permission'
import { setMenu, clearMenu } from '@/entities/menu'
import { authClient, setAccessToken, type AuthSession } from '@/shared/api'
import { env, ROUTES } from '@/shared/config'
import { reportError } from '@/shared/lib'
import { useGetCurrentUserQuery } from '../api/authApi'
import { mapMeResponse } from './mapMeResponse'

/**
 * `authClient.getUser()` never finds a session after a hard reload - the refresh token lives in
 * the OIDC client's in-memory store too, gone the same as the access token. When that happens,
 * try the boot-time silent-SSO iframe probe (V2.6.0 - see authClient.ts's trySilentSsoSignin doc
 * comment and CLAUDE.md's Auth section for why the old redirect-only design was reversed) before
 * giving up - if the Keycloak SSO cookie is still alive, this resolves a session with no
 * navigation at all, so a refresh never bounces the user out to Keycloak and back.
 *
 * Two routes must skip the probe even though useAuthBootstrap runs on every route (AppProviders
 * mounts it above the router):
 * - /auth/callback: AuthCallbackRoute is exchanging the real authorization code right now - a
 *   concurrent prompt=none iframe would race it over the same UserManager/state store.
 * - /login: LoginRedirect auto-fires signinRedirect() on mount regardless of this hook's status,
 *   so a probe here always loses to that top-level navigation and just orphans a PKCE state entry
 *   in sessionStorage.
 */
async function resolveBootSession(): Promise<AuthSession | null> {
  const existing = await authClient.getUser()
  if (existing) return existing
  if (!env.silentSso) return null
  const path = window.location.pathname
  if (path === ROUTES.authCallback || path === ROUTES.login) return null
  return await authClient.trySilentSsoSignin()
}

/**
 * Mount once, above the router (see AppProviders). Runs on every app load to rehydrate the
 * session that a page refresh wipes from memory - see resolveBootSession above for how - and only
 * calls GET /me once one is found. Resolves the user slice's 'loading' status to 'authenticated',
 * 'unauthenticated', or 'profileError' so route guards (ProtectedRoute, CatchAllRoute) can stop
 * treating "haven't checked yet" the same as "logged out" - and can tell a failed /me call apart
 * from no session at all.
 */
export function useAuthBootstrap() {
  const dispatch = useDispatch()
  const { t } = useTranslation()
  const status = useAuthStatus()
  // null = still asking authClient; true/false once it's answered.
  const [hasSession, setHasSession] = useState<boolean | null>(null)

  useEffect(() => {
    let cancelled = false
    resolveBootSession()
      .then((session) => {
        if (cancelled) return
        if (session) {
          setAccessToken(session.accessToken)
        }
        setHasSession(session !== null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        reportError(error, { context: 'useAuthBootstrap.resolveBootSession' })
        setHasSession(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const { data, isSuccess, isError } = useGetCurrentUserQuery(undefined, {
    skip: hasSession !== true,
  })

  useEffect(() => {
    // Only ever act while the boot-time check is still unresolved. Without this guard, the effect
    // would re-fire on every subsequent status change (e.g. an explicit logout dispatching
    // clearCurrentUser) while this query's own cached isSuccess/data are still truthy from the
    // original boot resolution, immediately re-authenticating the user right after logout.
    if (status !== 'loading') return

    if (hasSession === false) {
      dispatch(clearCurrentUser())
      dispatch(clearPermissions())
      dispatch(clearMenu())
      return
    }

    if (isSuccess && data) {
      const mapped = mapMeResponse(data, t)
      dispatch(setCurrentUser(mapped.user))
      dispatch(setPermissions(mapped.permissions))
      dispatch(setMenu(mapped.menu))
    } else if (isError) {
      // The Keycloak session is valid (hasSession === true) but /me itself failed - distinct from
      // "not logged in" so ProtectedRoute/CatchAllRoute show ProfileErrorScreen instead of
      // bouncing to /login, which would just re-trigger a Keycloak sign-in that silently succeeds
      // via SSO and fails at /me again.
      dispatch(setProfileError())
    }
  }, [hasSession, isSuccess, isError, data, status, dispatch, t])
}
