import { http, HttpResponse } from 'msw'
import { env } from '@/shared/config'

/**
 * Default handlers used by every test unless a test overrides them with server.use(). Login/logout
 * are OIDC redirects handled entirely by shared/api/authClient.ts's mock client (see .env.test) -
 * there's nothing to mock at the network layer for them, only GET /me.
 */
export const handlers = [
  // Component tests render pages directly (see renderWithProviders), not through AppProviders, so
  // useAuthBootstrap's GET /me call normally never fires in unit tests - this exists for tests
  // that do exercise it directly (useAuthBootstrap.test.tsx, AuthCallbackRoute.test.tsx). Defaults
  // to "no session" (401) since most tests don't want a session silently assumed.
  http.get(`${env.apiBaseUrl}/me`, () => new HttpResponse(null, { status: 401 })),
]
