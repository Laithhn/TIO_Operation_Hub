import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router'
import { clearCurrentUser } from '@/entities/user'
import { clearPermissions } from '@/entities/permission'
import { clearMenu } from '@/entities/menu'
import { ROUTES } from '@/shared/config'
import { authClient, setAccessToken } from '@/shared/api'

export function useLogout() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  async function logout() {
    try {
      // Real client: RP-initiated logout - navigates the browser away to end the Keycloak
      // session too (not just the local one), and never resolves. Mock client: resolves
      // immediately, so the cleanup below runs exactly as it would if the real call had
      // somehow returned.
      await authClient.signoutRedirect()
    } finally {
      setAccessToken(null)
      dispatch(clearCurrentUser())
      dispatch(clearPermissions())
      dispatch(clearMenu())
      // Navigate explicitly: menu-driven placeholder pages render through the
      // top-level catch-all route, not ProtectedRoute, so without this a
      // logout there re-renders CatchAllRoute as unauthenticated - i.e. the
      // 404 page - instead of redirecting to /login.
      await navigate(ROUTES.login, { replace: true })
    }
  }

  return { logout }
}
