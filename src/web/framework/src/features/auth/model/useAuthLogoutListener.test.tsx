import { describe, expect, it } from 'vitest'
import { renderWithProviders } from '@/test/renderWithProviders'
import { emitAuthLogout } from '@/shared/lib'
import { setCurrentUser } from '@/entities/user'
import { setPermissions } from '@/entities/permission'
import { setMenu } from '@/entities/menu'
import { useAuthLogoutListener } from './useAuthLogoutListener'

function Listener() {
  useAuthLogoutListener()
  return null
}

function seedSession(store: ReturnType<typeof renderWithProviders>['store']) {
  store.dispatch(setCurrentUser({ id: '1', displayName: 'Jane', email: 'jane@example.com' }))
  store.dispatch(setPermissions(['dashboard.view']))
  store.dispatch(setMenu([{ id: 'dashboard', labelKey: 'nav.dashboard', route: '/' }]))
}

describe('useAuthLogoutListener', () => {
  it('clears user, permissions, and menu when baseApi reports a failed refresh', () => {
    const { store } = renderWithProviders(<Listener />)
    seedSession(store)

    emitAuthLogout()

    expect(store.getState().user.status).toBe('unauthenticated')
    expect(store.getState().permission.permissions).toEqual([])
    expect(store.getState().menu.items).toEqual([])
  })

  it('stops listening after unmount', () => {
    const { store, unmount } = renderWithProviders(<Listener />)
    seedSession(store)

    unmount()
    emitAuthLogout()

    expect(store.getState().user.status).toBe('authenticated')
  })
})
