import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ROUTES } from '@/shared/config'
import { useAuthStatus } from '@/entities/user'
import { useHasPermission } from '@/entities/permission'
import { AuthBootstrapSkeleton } from './AuthBootstrapSkeleton'
import { ProfileErrorScreen } from './ProfileErrorScreen'

export interface ProtectedRouteProps {
  children: ReactNode
  requiredPermission?: string
}

/**
 * UX-level guard only. The backend must independently authorize every API
 * call - a route rendering here does not imply the data behind it is
 * accessible. See docs/PROJECT_PLAN.md - "Dynamic, security-driven menu".
 */
export function ProtectedRoute({ children, requiredPermission }: ProtectedRouteProps) {
  const status = useAuthStatus()
  const hasPermission = useHasPermission(requiredPermission)
  const location = useLocation()

  // 'loading' means useAuthBootstrap's session check hasn't resolved yet -
  // treat this as neither logged-in nor logged-out, since a page refresh
  // resets this same status to 'loading' every time (see AuthBootstrapSkeleton).
  if (status === 'loading') {
    return <AuthBootstrapSkeleton />
  }

  if (status === 'profileError') {
    return <ProfileErrorScreen />
  }

  if (status !== 'authenticated') {
    // `from` is read back by LoginRedirect to land the user on the page this deep
    // link originally pointed at once they've signed in.
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />
  }

  if (!hasPermission) {
    return <Navigate to={ROUTES.home} replace />
  }

  return children
}
