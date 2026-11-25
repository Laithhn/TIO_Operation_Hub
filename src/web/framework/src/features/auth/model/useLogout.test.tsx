import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Routes, Route } from 'react-router'
import { renderWithProviders } from '@/test/renderWithProviders'
import { setCurrentUser } from '@/entities/user'
import { useLogout } from './useLogout'

function LogoutButton() {
  const { logout } = useLogout()
  return <button onClick={() => void logout()}>Log out</button>
}

describe('useLogout', () => {
  it('clears the session and navigates to /login, even from a route ProtectedRoute does not guard', async () => {
    // Regression: menu-driven placeholder pages render through the top-level
    // catch-all route (no ProtectedRoute redirect), so logout used to leave
    // the URL in place and re-render the catch-all as the 404 page.
    const { store } = renderWithProviders(
      <Routes>
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="*" element={<LogoutButton />} />
      </Routes>,
      { route: '/some/menu-driven/placeholder' },
    )
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Jane Doe', email: 'jane@example.com' }))

    await userEvent.click(screen.getByRole('button', { name: /log out/i }))

    expect(await screen.findByText(/login page/i)).toBeInTheDocument()
    expect(store.getState().user.status).toBe('unauthenticated')
  })
})
