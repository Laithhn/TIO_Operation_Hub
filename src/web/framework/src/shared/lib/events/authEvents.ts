/**
 * Decouples shared/api (which cannot depend on features/auth - it's a higher
 * layer) from the auth flow. baseApi emits 'auth:logout' when a token refresh
 * fails; features/auth subscribes and clears its state. Keeps FSD layering
 * intact without a circular import.
 */
const authEventTarget = new EventTarget()
const LOGOUT_EVENT = 'auth:logout'

export function emitAuthLogout(): void {
  authEventTarget.dispatchEvent(new Event(LOGOUT_EVENT))
}

export function onAuthLogout(callback: () => void): () => void {
  authEventTarget.addEventListener(LOGOUT_EVENT, callback)
  return () => authEventTarget.removeEventListener(LOGOUT_EVENT, callback)
}
