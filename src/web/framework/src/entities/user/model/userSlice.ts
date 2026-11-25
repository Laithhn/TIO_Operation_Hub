import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { User } from './types'

/**
 * 'loading' is the initial state (not 'unauthenticated') so route guards can tell "haven't
 * checked the session yet" apart from "checked, and there isn't one" - see
 * features/auth/model/useAuthBootstrap.ts, which resolves this once per app load from the OIDC
 * client's in-memory session. 'profileError' is a third, distinct outcome: the Keycloak session
 * itself is valid, but the follow-up GET /me call failed - route guards must not treat this the
 * same as 'unauthenticated' (bouncing to /login would just re-trigger a Keycloak sign-in that
 * immediately succeeds via SSO and fails at /me again, an invisible loop) - see ProfileErrorScreen.
 */
export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'profileError'

export interface UserState {
  currentUser: User | null
  status: AuthStatus
}

const initialState: UserState = {
  currentUser: null,
  status: 'loading',
}

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setCurrentUser(state, action: PayloadAction<User>) {
      state.currentUser = action.payload
      state.status = 'authenticated'
    },
    clearCurrentUser(state) {
      state.currentUser = null
      state.status = 'unauthenticated'
    },
    setProfileError(state) {
      state.currentUser = null
      state.status = 'profileError'
    },
  },
})

export const { setCurrentUser, clearCurrentUser, setProfileError } = userSlice.actions
export const userReducer = userSlice.reducer
