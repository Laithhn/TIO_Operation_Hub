import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { claimStorageKey, readPersisted } from '@/shared/lib'

export const NAV_DOMAIN_STORAGE_KEY = 'vitip-nav-domain'
claimStorageKey(NAV_DOMAIN_STORAGE_KEY)

function isStoredDomainId(value: string): value is string {
  return value.length > 0
}

export interface NavDomainState {
  /** The domain the user last picked (a depth-0 menu node id), or null before any pick. Only a
   * preference - see resolveSelectedDomain for how it's reconciled with the menu and the URL. */
  selectedDomainId: string | null
  /** The welcome after a fresh sign-in (never after a page refresh): `pending` once the sign-in
   * callback is done, until the top nav has opened the domain picker; `ready` once it has (or
   * there is no picker), for the application to show what it opens over it (its assistant);
   * null when there is nothing (left) to welcome. Not persisted. */
  signInWelcome: SignInWelcome
}

export type SignInWelcome = 'pending' | 'ready' | null

const initialState: NavDomainState = {
  selectedDomainId: readPersisted(NAV_DOMAIN_STORAGE_KEY, isStoredDomainId, '') || null,
  signInWelcome: null,
}

const navDomainSlice = createSlice({
  name: 'navDomain',
  initialState,
  reducers: {
    setSelectedDomain(state, action: PayloadAction<string>) {
      state.selectedDomainId = action.payload
    },
    /** A fresh sign-in finished - the top nav opens the domain picker. */
    startSignInWelcome(state) {
      state.signInWelcome = 'pending'
    },
    /** The domain picker is open (or there is none) - the application may open its own. */
    signInWelcomeReady(state) {
      if (state.signInWelcome === 'pending') state.signInWelcome = 'ready'
    },
    /** The welcome is over (the application has shown its part). */
    endSignInWelcome(state) {
      state.signInWelcome = null
    },
  },
})

export const { setSelectedDomain, startSignInWelcome, signInWelcomeReady, endSignInWelcome } =
  navDomainSlice.actions
export const navDomainReducer = navDomainSlice.reducer
