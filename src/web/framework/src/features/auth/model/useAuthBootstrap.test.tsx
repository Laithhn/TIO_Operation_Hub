import { afterEach, describe, expect, it, vi } from 'vitest'
import { waitFor } from '@testing-library/react'
import { http, HttpResponse, delay } from 'msw'
import { server } from '@/test/mocks/server'
import { env, ROUTES } from '@/shared/config'
import { authClient } from '@/shared/api'
import { renderWithProviders } from '@/test/renderWithProviders'
import { setCurrentUser } from '@/entities/user'
import { useAuthBootstrap } from './useAuthBootstrap'

function Bootstrapper() {
  useAuthBootstrap()
  return null
}

const meResponse = {
  subject: '7',
  preferredUsername: 'boot',
  name: 'Boot User',
  email: 'boot@example.com',
  roles: ['Demo.User'],
  rights: ['dashboard.view'],
  menu: [{ id: 'dashboard', labelKey: 'nav.dashboard', route: '/' }],
}

// AUTH_MODE=mock (see .env.test) makes `authClient` a fake in-memory session, not a real Keycloak
// client - signinRedirect()/signoutRedirect() resolve immediately instead of navigating, which is
// exactly what lets these tests seed/clear a "session exists" state directly.
afterEach(async () => {
  await authClient.signoutRedirect()
  window.history.pushState({}, '', '/')
  vi.restoreAllMocks()
})

describe('useAuthBootstrap', () => {
  it('rehydrates the session when a Keycloak session exists and GET /me succeeds', async () => {
    await authClient.signinRedirect('/some/page')
    server.use(http.get(`${env.apiBaseUrl}/me`, () => HttpResponse.json(meResponse)))

    const { store } = renderWithProviders(<Bootstrapper />)

    await waitFor(() => expect(store.getState().user.status).toBe('authenticated'))
    expect(store.getState().user.currentUser?.displayName).toBe('Boot User')
    expect(store.getState().permission.permissions).toEqual(['dashboard.view'])
    expect(store.getState().menu.items).toHaveLength(1)
  })

  it('resolves to unauthenticated when no Keycloak session exists, without calling GET /me', async () => {
    // No authClient.signinRedirect() call - getUser() resolves to null, so GET /me must never
    // fire at all (the default handler 401s it if it does, which would also resolve this
    // correctly, but the point of this path is that it's skipped entirely). This also silently
    // exercises resolveBootSession's silent-SSO fallthrough: the mock client's own
    // trySilentSsoSignin() runs here too (env.silentSso defaults to true) and returns null since
    // there's no session, the same "probe found nothing" path the dedicated test below spies on
    // explicitly.
    const { store } = renderWithProviders(<Bootstrapper />)

    await waitFor(() => expect(store.getState().user.status).toBe('unauthenticated'))
    expect(store.getState().user.currentUser).toBeNull()
  })

  it('resolves to profileError when the Keycloak session is valid but GET /me fails', async () => {
    await authClient.signinRedirect('/some/page')
    server.use(http.get(`${env.apiBaseUrl}/me`, () => new HttpResponse(null, { status: 500 })))

    const { store } = renderWithProviders(<Bootstrapper />)

    await waitFor(() => expect(store.getState().user.status).toBe('profileError'))
    expect(store.getState().user.currentUser).toBeNull()
  })

  it('authenticates via the silent-SSO probe when no in-memory session exists', async () => {
    // No signinRedirect() call - getUser() resolves to null, same as a hard reload. The mock
    // client's own trySilentSsoSignin would also resolve null here (no session), so it's spied to
    // simulate the Keycloak SSO cookie still being alive - the actual iframe path is exercised
    // manually against a live realm (see the plan), not here.
    vi.spyOn(authClient, 'trySilentSsoSignin').mockResolvedValue({
      accessToken: 'silent-sso-token',
    })
    server.use(http.get(`${env.apiBaseUrl}/me`, () => HttpResponse.json(meResponse)))

    const { store } = renderWithProviders(<Bootstrapper />)

    await waitFor(() => expect(store.getState().user.status).toBe('authenticated'))
    expect(store.getState().user.currentUser?.displayName).toBe('Boot User')
  })

  it('falls through to unauthenticated when the silent-SSO probe finds no session', async () => {
    const probe = vi.spyOn(authClient, 'trySilentSsoSignin').mockResolvedValue(null)

    const { store } = renderWithProviders(<Bootstrapper />)

    await waitFor(() => expect(store.getState().user.status).toBe('unauthenticated'))
    expect(probe).toHaveBeenCalled()
  })

  it('does not probe on /auth/callback - AuthCallbackRoute owns the real code exchange there', async () => {
    window.history.pushState({}, '', ROUTES.authCallback)
    const probe = vi.spyOn(authClient, 'trySilentSsoSignin')

    const { store } = renderWithProviders(<Bootstrapper />)

    await waitFor(() => expect(store.getState().user.status).toBe('unauthenticated'))
    expect(probe).not.toHaveBeenCalled()
  })

  it('does not probe on /login - LoginRedirect already auto-fires signinRedirect there', async () => {
    window.history.pushState({}, '', ROUTES.login)
    const probe = vi.spyOn(authClient, 'trySilentSsoSignin')

    const { store } = renderWithProviders(<Bootstrapper />)

    await waitFor(() => expect(store.getState().user.status).toBe('unauthenticated'))
    expect(probe).not.toHaveBeenCalled()
  })

  it('does not probe when env.silentSso is disabled', async () => {
    const originalSilentSso = env.silentSso
    // env is a plain object (the `as const` is TS-only, not Object.freeze) - mutate the one
    // property this test needs rather than remounting the whole module graph via vi.doMock.
    ;(env as { silentSso: boolean }).silentSso = false
    const probe = vi.spyOn(authClient, 'trySilentSsoSignin')

    try {
      const { store } = renderWithProviders(<Bootstrapper />)
      await waitFor(() => expect(store.getState().user.status).toBe('unauthenticated'))
      expect(probe).not.toHaveBeenCalled()
    } finally {
      ;(env as { silentSso: boolean }).silentSso = originalSilentSso
    }
  })

  it('never clobbers a session that resolved before the probe finished', async () => {
    await authClient.signinRedirect('/some/page')
    server.use(
      http.get(`${env.apiBaseUrl}/me`, async () => {
        await delay(50)
        return new HttpResponse(null, { status: 500 })
      }),
    )

    const { store } = renderWithProviders(<Bootstrapper />)
    // an explicit login resolves the status while the probe is still in flight
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Fast Login', email: 'f@example.com' }))

    await waitFor(() => expect(store.getState().user.status).toBe('authenticated'))
    // give the failing probe time to settle - the guard must leave the session alone
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(store.getState().user.status).toBe('authenticated')
    expect(store.getState().user.currentUser?.displayName).toBe('Fast Login')
  })
})
