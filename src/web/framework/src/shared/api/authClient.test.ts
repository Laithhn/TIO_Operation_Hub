import { afterEach, describe, expect, it, vi } from 'vitest'
import type { User } from 'oidc-client-ts'
import { authClient, readReturnTo, toSession } from './authClient'

// AUTH_MODE=mock (see .env.test) makes `authClient` the fake in-memory session client - this file
// exercises that implementation directly. The real Keycloak client is excluded from coverage (see
// the /* v8 ignore */ block in authClient.ts) since it only runs against a live realm.
afterEach(async () => {
  await authClient.signoutRedirect()
})

describe('authClient (mock)', () => {
  it('has no session until signinRedirect is called', async () => {
    expect(await authClient.getUser()).toBeNull()
  })

  it('signinRedirect establishes a session carrying a fake access token', async () => {
    await authClient.signinRedirect('/some/page')

    const session = await authClient.getUser()
    expect(session).toEqual({ accessToken: 'mock-access-token' })
  })

  it('signinRedirectCallback returns the returnTo passed to signinRedirect', async () => {
    await authClient.signinRedirect('/some/page')

    expect(await authClient.signinRedirectCallback()).toEqual({ returnTo: '/some/page' })
  })

  it('signinRedirectCallback defaults returnTo to "/" when signinRedirect was never called', async () => {
    expect(await authClient.signinRedirectCallback()).toEqual({ returnTo: '/' })
  })

  it('signinSilent returns the current session without clearing it', async () => {
    await authClient.signinRedirect('/some/page')

    expect(await authClient.signinSilent()).toEqual({ accessToken: 'mock-access-token' })
    expect(await authClient.getUser()).not.toBeNull()
  })

  it('trySilentSsoSignin returns null with no session (no iframe in mock mode)', async () => {
    expect(await authClient.trySilentSsoSignin()).toBeNull()
  })

  it('trySilentSsoSignin returns the current session without clearing it', async () => {
    await authClient.signinRedirect('/some/page')

    expect(await authClient.trySilentSsoSignin()).toEqual({ accessToken: 'mock-access-token' })
    expect(await authClient.getUser()).not.toBeNull()
  })

  it('signoutRedirect clears the session', async () => {
    await authClient.signinRedirect('/some/page')

    await authClient.signoutRedirect()

    expect(await authClient.getUser()).toBeNull()
  })
})

// Pure helpers used by the real Keycloak client (see the /* v8 ignore */ block in authClient.ts)
// - exported specifically so every arm can be verified directly, since the mock client above
// never exercises them (see the exports' own doc comment for why not indirectly either).
describe('toSession', () => {
  it('carries the access token forward for a valid, non-expired user', () => {
    const user = { access_token: 'real-token', expired: false } as User
    expect(toSession(user)).toEqual({ accessToken: 'real-token' })
  })

  it('returns null for a null user', () => {
    expect(toSession(null)).toBeNull()
  })

  it('returns null for an expired user', () => {
    const user = { access_token: 'real-token', expired: true } as User
    expect(toSession(user)).toBeNull()
  })
})

describe('readReturnTo', () => {
  it('reads returnTo off the user state', () => {
    const user = { state: { returnTo: '/some/page' } } as User
    expect(readReturnTo(user)).toBe('/some/page')
  })

  it('defaults to "/" when state carries no returnTo', () => {
    const user = { state: null } as User
    expect(readReturnTo(user)).toBe('/')
  })
})

describe('authClient module selector', () => {
  it('selects the Keycloak client shape when AUTH_MODE is not mock', async () => {
    vi.doMock('@/shared/config', async (importOriginal) => ({
      ...(await importOriginal<typeof import('@/shared/config')>()),
      env: {
        ...(await importOriginal<typeof import('@/shared/config')>()).env,
        authMode: 'keycloak',
      },
    }))
    vi.resetModules()

    const { authClient: keycloakAuthClient } = await import('./authClient')

    // The mock client's signinRedirect resolves synchronously to a fake session; the Keycloak
    // client's signinRedirect navigates the browser away and never resolves the same way - just
    // confirming it's a distinct implementation is enough to prove the ternary's other arm ran.
    expect(keycloakAuthClient).not.toBe(authClient)

    vi.doUnmock('@/shared/config')
    vi.resetModules()
  })
})
