import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { setCurrentUser, clearCurrentUser, setProfileError } from '@/entities/user'
import { ProtectedRoute } from './ProtectedRoute'

const createStore = createTestStore

function renderProtectedRoute(store: ReturnType<typeof createStore>) {
  return renderWithProviders(
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <div>Protected content</div>
          </ProtectedRoute>
        }
      />
      <Route path="/login" element={<div>Login page</div>} />
    </Routes>,
    { store },
  )
}

describe('ProtectedRoute', () => {
  it('shows a loading state while the session check is in flight', () => {
    // Default slice status is 'loading' until useAuthBootstrap resolves it.
    renderProtectedRoute(createStore())
    expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument()
  })

  it('redirects to /login once the session check resolves to unauthenticated', () => {
    const store = createStore()
    store.dispatch(clearCurrentUser())
    renderProtectedRoute(store)
    expect(screen.getByText(/login page/i)).toBeInTheDocument()
  })

  it('renders its children once authenticated', () => {
    const store = createStore()
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Jane Doe', email: 'jane@example.com' }))
    renderProtectedRoute(store)
    expect(screen.getByText(/protected content/i)).toBeInTheDocument()
  })

  it('shows ProfileErrorScreen instead of redirecting when the session is valid but GET /me failed', () => {
    const store = createStore()
    store.dispatch(setProfileError())
    renderProtectedRoute(store)

    expect(screen.getByRole('alert')).toHaveTextContent(/couldn't load your profile/i)
    expect(screen.queryByText(/protected content/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/login page/i)).not.toBeInTheDocument()
  })
})
