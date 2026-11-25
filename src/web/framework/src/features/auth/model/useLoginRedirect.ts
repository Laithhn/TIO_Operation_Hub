import { useState } from 'react'
import { useNavigate } from 'react-router'
import { authClient } from '@/shared/api'
import { ROUTES, env } from '@/shared/config'
import { reportError } from '@/shared/lib'

/**
 * Starts the Keycloak OIDC Authorization Code + PKCE flow. Under AUTH_MODE=mock (see env.ts),
 * `authClient.signinRedirect()` resolves immediately with no real navigation at all, so an
 * explicit `navigate(ROUTES.authCallback)` is required - without it, mock mode would leave the
 * user stranded on /login after "signing in". For the real client, `signinRedirect()` initiates a
 * `window.location` navigation to Keycloak; that promise can resolve before the browser has
 * actually unloaded the page (navigation is asynchronous), so calling `navigate()` here too would
 * be a genuine race - on a slow paint it could briefly mount AuthCallbackRoute with no `code`/
 * `state` present, flashing a "couldn't sign you in" error right before the real navigation wins.
 * Only the mock client needs the explicit navigate; the real one is left to navigate on its own.
 */
export function useLoginRedirect() {
  const navigate = useNavigate()
  const [isRedirecting, setIsRedirecting] = useState(false)
  const [error, setError] = useState<unknown>(null)

  // Callers invoke this from a synchronous onClick via `void login(...)` (no await, no catch),
  // so it must never throw - a rejection here would surface only as an unhandled promise
  // rejection, not the `error` state below. Report and swallow instead.
  async function login(returnTo: string) {
    setIsRedirecting(true)
    setError(null)
    try {
      await authClient.signinRedirect(returnTo)
      if (env.authMode === 'mock') {
        await navigate(ROUTES.authCallback)
      }
    } catch (caughtError) {
      reportError(caughtError, { context: 'useLoginRedirect.login' })
      setIsRedirecting(false)
      setError(caughtError)
    }
  }

  return { login, isRedirecting, error }
}
