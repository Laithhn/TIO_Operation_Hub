import { afterEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { env } from '@/shared/config'
import { authClient } from '@/shared/api'
import { renderWithProviders } from '@/test/renderWithProviders'
import { AuthCallbackRoute } from './AuthCallbackRoute'

const meResponse = {
  subject: '1',
  preferredUsername: 'jdoe',
  name: 'Jane Doe',
  email: 'jane@example.com',
  roles: [],
  rights: ['dashboard.view'],
  menu: [{ id: 'dashboard', labelKey: 'nav.dashboard', route: '/' }],
}

// AUTH_MODE=mock (see .env.test) makes authClient a fake in-memory session - signinRedirect()
// seeds it, exactly what completeSignIn() expects to find already in place on this route.
afterEach(async () => {
  await authClient.signoutRedirect()
})

describe('AuthCallbackRoute', () => {
  it('completes sign-in and returns to the page that triggered it', async () => {
    await authClient.signinRedirect('/ui-components')
    server.use(http.get(`${env.apiBaseUrl}/me`, () => HttpResponse.json(meResponse)))

    const { store } = renderWithProviders(
      <Routes>
        <Route path="/auth/callback" element={<AuthCallbackRoute />} />
        <Route path="/ui-components" element={<div>UI components page</div>} />
      </Routes>,
      { route: '/auth/callback' },
    )

    expect(await screen.findByText(/ui components page/i)).toBeInTheDocument()
    expect(store.getState().user.status).toBe('authenticated')
    expect(store.getState().user.currentUser?.displayName).toBe('Jane Doe')
    expect(store.getState().permission.permissions).toEqual(['dashboard.view'])
    // a fresh sign-in opens on the domain picker
    expect(store.getState().navDomain.signInWelcome).toBe('pending')
  })

  it('shows a translated error with a link back to sign-in when GET /me fails', async () => {
    await authClient.signinRedirect('/')
    server.use(http.get(`${env.apiBaseUrl}/me`, () => new HttpResponse(null, { status: 500 })))

    renderWithProviders(
      <Routes>
        <Route path="/auth/callback" element={<AuthCallbackRoute />} />
      </Routes>,
      { route: '/auth/callback' },
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't finish signing you in/i)
    expect(screen.getByRole('link', { name: /back to sign in/i })).toHaveAttribute('href', '/login')
  })
})
