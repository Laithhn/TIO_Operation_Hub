import { useSelector } from 'react-redux'
import type { NavDomainState, SignInWelcome } from '../model/navDomainSlice'

/** Where the welcome after a fresh sign-in stands - see `NavDomainState.signInWelcome`. */
export function useSignInWelcome(): SignInWelcome {
  return useSelector((state: { navDomain: NavDomainState }) => state.navDomain.signInWelcome)
}
