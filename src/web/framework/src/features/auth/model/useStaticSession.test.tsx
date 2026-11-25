import { describe, expect, it } from 'vitest'
import { act } from '@testing-library/react'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { clearCurrentUser } from '@/entities/user'
import { useStaticSession, type StaticSession } from './useStaticSession'

const SESSION: StaticSession = {
  user: { id: 'static', displayName: 'Static User', email: 'static@example.com' },
  permissions: ['home.view'],
  menu: [{ id: 'home', labelKey: 'nav.home', route: '/' }],
}

function Host() {
  useStaticSession(SESSION)
  return null
}

describe('useStaticSession', () => {
  it('seeds user, permissions and menu at boot, resolving the status to authenticated', () => {
    const store = createTestStore()
    expect(store.getState().user.status).toBe('loading')

    renderWithProviders(<Host />, { store })

    expect(store.getState().user.status).toBe('authenticated')
    expect(store.getState().user.currentUser?.displayName).toBe('Static User')
    expect(store.getState().permission.permissions).toEqual(['home.view'])
    expect(store.getState().menu.items.map((node) => node.id)).toEqual(['home'])
  })

  it('re-seeds after a logout - a static-session host is always signed in', () => {
    const store = createTestStore()
    renderWithProviders(<Host />, { store })

    act(() => {
      store.dispatch(clearCurrentUser())
    })

    expect(store.getState().user.status).toBe('authenticated')
    expect(store.getState().user.currentUser?.id).toBe('static')
  })
})
