import { useEffect } from 'react'
import { useDispatch } from 'react-redux'
import { clearCurrentUser } from '@/entities/user'
import { clearPermissions } from '@/entities/permission'
import { clearMenu } from '@/entities/menu'
import { onAuthLogout } from '@/shared/lib'

/** Mount once (in app/composition) - clears client state when baseApi reports a failed token refresh. */
export function useAuthLogoutListener() {
  const dispatch = useDispatch()

  useEffect(() => {
    return onAuthLogout(() => {
      dispatch(clearCurrentUser())
      dispatch(clearPermissions())
      dispatch(clearMenu())
    })
  }, [dispatch])
}
