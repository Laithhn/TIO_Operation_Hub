import { afterEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Routes, Route } from 'react-router'
import { authClient } from '@/shared/api'
import { renderWithProviders } from '@/test/renderWithProviders'
import { useLoginRedirect } from './useLoginRedirect'

function LoginButton() {
  const { login, isRedirecting, error } = useLoginRedirect()
  return (
    <div>
      <button disabled={isRedirecting} onClick={() => void login('/target')}>
        Sign in
      </button>
      {error !== null && <span>error</span>}
    </div>
  )
}

afterEach(async () => {
  vi.restoreAllMocks()
  await authClient.signoutRedirect()
})

describe('useLoginRedirect', () => {
  it('navigates to the auth callback route after signinRedirect resolves', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <Routes>
        <Route path="/" element={<LoginButton />} />
        <Route path="/auth/callback" element={<div>Callback route</div>} />
      </Routes>,
    )

    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText(/callback route/i)).toBeInTheDocument()
  })

  it('surfaces an error and re-enables the button when signinRedirect throws', async () => {
    vi.spyOn(authClient, 'signinRedirect').mockRejectedValueOnce(new Error('boom'))
    const user = userEvent.setup()
    renderWithProviders(<LoginButton />)

    await user.click(screen.getByRole('button', { name: /sign in/i }))

    await waitFor(() => expect(screen.getByText('error')).toBeInTheDocument())
    expect(screen.getByRole('button', { name: /sign in/i })).toBeEnabled()
  })
})
