import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import { renderWithProviders } from '@/test/renderWithProviders'
import { authClient } from '@/shared/api'
import { env } from '@/shared/config'
import { LoginRedirect } from './LoginRedirect'

// `env` is a frozen-looking `as const` object, but that's type-only - mutate it directly for the
// span of a test, same pattern as widgets/BaseMap/ui/BaseMap.test.tsx's envOverride.
const envOverride = env as { authMode: typeof env.authMode }
const originalAuthMode = env.authMode

afterEach(async () => {
  envOverride.authMode = originalAuthMode
  vi.restoreAllMocks()
  await authClient.signoutRedirect()
})

// Under AUTH_MODE=mock (the default in this test suite - see .env.test) the card stays
// click-to-sign-in and every branch here is inert; these tests force AUTH_MODE=keycloak to reach
// the auto-start redirect path, which .env.test never exercises on its own.
describe('LoginRedirect (AUTH_MODE=keycloak)', () => {
  it('auto-starts the sign-in redirect once on mount and shows the in-flight loader', () => {
    envOverride.authMode = 'keycloak'
    const signinRedirect = vi.spyOn(authClient, 'signinRedirect').mockImplementation(
      () => new Promise(() => {}), // never resolves - keeps error === null so the loader stays up
    )

    renderWithProviders(<LoginRedirect mode="dark" />)

    expect(screen.getByLabelText('Signing in...')).toBeInTheDocument()
    expect(signinRedirect).toHaveBeenCalledTimes(1)
  })

  it('does not restart the redirect on a rerender (once-per-mount guard)', () => {
    envOverride.authMode = 'keycloak'
    const signinRedirect = vi
      .spyOn(authClient, 'signinRedirect')
      .mockImplementation(() => new Promise(() => {}))

    const { rerender } = renderWithProviders(<LoginRedirect mode="dark" />)
    rerender(<LoginRedirect mode="light" />)

    expect(signinRedirect).toHaveBeenCalledTimes(1)
  })

  it('falls back to the manual card with an error message when the redirect fails', async () => {
    envOverride.authMode = 'keycloak'
    vi.spyOn(authClient, 'signinRedirect').mockRejectedValueOnce(new Error('boom'))

    renderWithProviders(<LoginRedirect mode="dark" />)

    await waitFor(() =>
      expect(
        screen.getByText("We couldn't start the sign-in process. Please try again."),
      ).toBeInTheDocument(),
    )
    expect(screen.queryByLabelText('Signing in...')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeEnabled()
  })
})
