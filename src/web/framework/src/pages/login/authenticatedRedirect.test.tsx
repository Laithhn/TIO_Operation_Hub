import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { setCurrentUser } from '@/entities/user'
import { ROUTES } from '@/shared/config'
import LoginPage from './index'

describe('LoginPage when already authenticated', () => {
  it('redirects home instead of rendering the sign-in card', () => {
    const store = createTestStore()
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Jane Doe', email: 'jane@example.com' }))

    renderWithProviders(
      <Routes>
        <Route path={ROUTES.login} element={<LoginPage />} />
        <Route path={ROUTES.home} element={<div data-testid="home" />} />
      </Routes>,
      { store, route: ROUTES.login },
    )

    expect(screen.getByTestId('home')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /sign in/i })).not.toBeInTheDocument()
  })
})
