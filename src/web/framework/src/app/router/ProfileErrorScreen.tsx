import { useTranslation } from 'react-i18next'
import { Button, Typography } from '@/shared/ui'

/**
 * Shown by ProtectedRoute/CatchAllRoute when status === 'profileError' - the Keycloak session is
 * valid, but GET /me failed (see useAuthBootstrap/AuthCallbackRoute). Deliberately distinct from
 * AuthBootstrapSkeleton: bouncing this case to /login like a plain 'unauthenticated' would just
 * re-trigger a Keycloak sign-in that immediately succeeds via SSO and fails at /me again - an
 * invisible loop with no way out. Retry reloads the page, which re-runs the whole bootstrap flow
 * from scratch (authClient.getUser() -> GET /me), consistent with how session restore already
 * works everywhere else in the app.
 */
export function ProfileErrorScreen() {
  const { t } = useTranslation()

  return (
    <div
      role="alert"
      className="flex h-full flex-col items-center justify-center gap-4 bg-background p-6 text-center"
    >
      <Typography variant="title">
        {t('auth.profileErrorTitle', "We couldn't load your profile")}
      </Typography>
      <Typography variant="body" className="max-w-md text-muted-foreground">
        {t(
          'auth.profileErrorDescription',
          'You signed in successfully, but we were unable to load your account details. Please try again.',
        )}
      </Typography>
      <Button onClick={() => window.location.reload()}>{t('auth.retry', 'Retry')}</Button>
    </div>
  )
}
