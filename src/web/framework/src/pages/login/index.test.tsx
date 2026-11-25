import { afterEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { authClient } from '@/shared/api'
import { renderWithProviders } from '@/test/renderWithProviders'
import LoginPage from './index'

// AUTH_MODE=mock (see .env.test) makes authClient a fake in-memory session that
// signinRedirect() sets synchronously instead of navigating away.
afterEach(async () => {
  await authClient.signoutRedirect()
})

describe('LoginPage', () => {
  it('renders the sign-in card', () => {
    renderWithProviders(<LoginPage />)

    expect(screen.getByRole('heading', { name: /vitip/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
  })

  it('starts the sign-in flow when the button is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<LoginPage />)

    expect(await authClient.getUser()).toBeNull()

    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await authClient.getUser()).not.toBeNull()
  })
})
