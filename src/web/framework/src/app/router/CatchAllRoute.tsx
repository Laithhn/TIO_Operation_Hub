import { lazy, Suspense } from 'react'
import { Navigate, useLocation } from 'react-router'
import { ROUTES } from '@/shared/config'
import { AppLayout } from '@/app/layout/AppLayout'
import { useAuthStatus } from '@/entities/user'
import PlaceholderPageSkeleton from '@/pages/placeholder/Skeleton'
import { AuthBootstrapSkeleton } from './AuthBootstrapSkeleton'
import { ProfileErrorScreen } from './ProfileErrorScreen'

const PlaceholderPage = lazy(() => import('@/pages/placeholder'))

/**
 * The single catch-all for every unmatched path.
 *
 * Loading: useAuthBootstrap's session check hasn't resolved yet - crucially,
 * this is what a hard refresh of an authenticated, menu-driven page (e.g.
 * /command-center/geo-live) hits every time, since that wipes the in-memory
 * auth state this route used to check synchronously. Redirecting (or 404ing)
 * here would misroute every refresh - wait for the check instead.
 *
 * Unauthenticated: redirect to /login carrying state.from (the same contract
 * ProtectedRoute uses, read back by LoginRedirect), so a logged-out deep link
 * lands back on its page after sign-in. This is deliberately uniform for
 * EVERY unmatched path - menu-driven placeholder routes and outright bogus
 * URLs behave identically, so a logged-out visitor still can't probe which
 * pages exist (the "no page enumeration" security rule); a bogus URL simply
 * shows PlaceholderPage's not-found messaging after login instead of a
 * standalone 404 before it. (V1.26.0 - previously this branch rendered a
 * dedicated pages/not-found, which dead-ended real deep links.)
 *
 * Authenticated: rendered inside AppLayout so the header/top-nav chrome
 * stays up; PlaceholderPage resolves the title from the menu the login API
 * returned, falling back to not-found messaging for paths that aren't in
 * the menu either.
 */
export function CatchAllRoute() {
  const status = useAuthStatus()
  const location = useLocation()

  if (status === 'loading') {
    return <AuthBootstrapSkeleton />
  }

  if (status === 'profileError') {
    return <ProfileErrorScreen />
  }

  if (status !== 'authenticated') {
    return <Navigate to={ROUTES.login} replace state={{ from: location }} />
  }

  return (
    <AppLayout>
      <Suspense fallback={<PlaceholderPageSkeleton />}>
        <PlaceholderPage />
      </Suspense>
    </AppLayout>
  )
}
