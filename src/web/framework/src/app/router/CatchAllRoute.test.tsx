import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { Routes, Route } from 'react-router'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { clearCurrentUser, setProfileError } from '@/entities/user'
import { CatchAllRoute } from './CatchAllRoute'

const createStore = createTestStore

function renderCatchAll(store: ReturnType<typeof createStore>) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<div>Login page</div>} />
      <Route path="*" element={<CatchAllRoute />} />
    </Routes>,
    { store, route: '/some/menu-driven/placeholder' },
  )
}

describe('CatchAllRoute', () => {
  it('shows a loading state instead of redirecting while the session check is in flight', () => {
    // This is the regression this route guards against: before
    // useAuthBootstrap existed, a page refresh reset auth state to "logged
    // out" instantly, so any menu-driven page misrouted on every refresh
    // instead of transiently re-checking the session first.
    renderCatchAll(createStore())

    expect(screen.getByRole('status', { name: /loading/i })).toBeInTheDocument()
    expect(screen.queryByText(/login page/i)).not.toBeInTheDocument()
  })

  it('redirects to /login once the session check resolves to unauthenticated', async () => {
    // Uniform for every unmatched path (placeholder or bogus) - see the
    // no-page-enumeration note in CatchAllRoute itself.
    const store = createStore()
    store.dispatch(clearCurrentUser())
    renderCatchAll(store)

    expect(await screen.findByText(/login page/i)).toBeInTheDocument()
  })

  it('shows ProfileErrorScreen instead of redirecting when the session is valid but GET /me failed', () => {
    const store = createStore()
    store.dispatch(setProfileError())
    renderCatchAll(store)

    expect(screen.getByRole('alert')).toHaveTextContent(/couldn't load your profile/i)
    expect(screen.queryByText(/login page/i)).not.toBeInTheDocument()
  })
})
