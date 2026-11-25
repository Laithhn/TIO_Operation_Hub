import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { setCurrentUser, useAuthStatus, type User } from '@/entities/user'
import { setPermissions } from '@/entities/permission'
import { setMenu, type MenuNode } from '@/entities/menu'

/**
 * A session known up front, with no identity provider and no `/me` call behind it: the user,
 * the permissions and the menu the shell should render. This is how the framework runs on its
 * own (its `dev/` host: a hardcoded two-entry menu, never an API) and how a demo/storybook-style
 * host of an application could run - a real application never uses it; it gets all three from
 * `GET /me` through `useAuthBootstrap`.
 */
export interface StaticSession {
  user: User
  permissions: string[]
  menu: MenuNode[]
}

/**
 * Seeds the user/permission/menu slices from a `StaticSession` whenever the auth status isn't
 * 'authenticated' - at boot (replacing `useAuthBootstrap`'s session probe + `/me`), and again
 * after a logout: with no identity provider to sign back in against, a static-session host is
 * simply always signed in (the login page sends an already-authenticated visitor home).
 */
export function useStaticSession(session: StaticSession) {
  const dispatch = useDispatch()
  const status = useAuthStatus()

  useEffect(() => {
    if (status === 'authenticated') return
    dispatch(setCurrentUser(session.user))
    dispatch(setPermissions(session.permissions))
    dispatch(setMenu(session.menu))
  }, [status, session, dispatch])
}
