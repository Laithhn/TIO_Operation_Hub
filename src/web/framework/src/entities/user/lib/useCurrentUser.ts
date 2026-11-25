import { useSelector } from 'react-redux'
import type { AuthStatus, UserState } from '../model/userSlice'

type StateWithUser = { user: UserState }

export function useCurrentUser() {
  return useSelector((state: StateWithUser) => state.user.currentUser)
}

export function useAuthStatus(): AuthStatus {
  return useSelector((state: StateWithUser) => state.user.status)
}
