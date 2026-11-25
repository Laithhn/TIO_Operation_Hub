import { useEffect, useRef, useState } from 'react'
import { useDispatch } from 'react-redux'
import { useNavigate, Link } from 'react-router'
import { useTranslation } from 'react-i18next'
import { authClient, setAccessToken } from '@/shared/api'
import { setCurrentUser } from '@/entities/user'
import { setPermissions } from '@/entities/permission'
import { setMenu } from '@/entities/menu'
import { ROUTES } from '@/shared/config'
import { reportError } from '@/shared/lib'
import { BrandLoader, Button, Typography } from '@/shared/ui'
import { useTheme } from '@/features/theme-toggle'
import { useLazyGetCurrentUserQuery, mapMeResponse } from '@/features/auth'
import { startSignInWelcome } from '@/features/visible-menu'

/**
 * The OIDC redirect target that exchanges the Keycloak authorization code for tokens. Not a page
 * (no pageRoute() entry, no menu node) - registered directly in router/index.tsx, outside
 * ProtectedRoute and before the catch-all. Root container uses h-full/min-h-full, never h-dvh -
 * RootLayout (every top-level route's parent) already reserves footer height, same as
 * AuthBootstrapSkeleton.
 */
export function AuthCallbackRoute() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { mode } = useTheme()
  const [triggerGetCurrentUser] = useLazyGetCurrentUserQuery()
  const [failed, setFailed] = useState(false)
  // Guards against React 18 Strict Mode's dev-only double-invoke of effects, which would
  // otherwise try to consume the single-use authorization code twice and always fail the second
  // attempt.
  const hasRun = useRef(false)

  useEffect(() => {
    if (hasRun.current) return
    hasRun.current = true

    async function completeSignIn() {
      try {
        const { returnTo } = await authClient.signinRedirectCallback()
        const session = await authClient.getUser()
        if (!session) {
          throw new Error(
            'authClient.getUser() returned no session right after signinRedirectCallback()',
          )
        }
        setAccessToken(session.accessToken)

        const response = await triggerGetCurrentUser().unwrap()
        const mapped = mapMeResponse(response, t)
        dispatch(setCurrentUser(mapped.user))
        dispatch(setPermissions(mapped.permissions))
        dispatch(setMenu(mapped.menu))
        // a fresh sign-in (not a refresh) opens on the domain picker - see signInWelcome
        dispatch(startSignInWelcome())

        await navigate(returnTo, { replace: true })
      } catch (error) {
        reportError(error, { context: 'AuthCallbackRoute.completeSignIn' })
        setFailed(true)
      }
    }

    void completeSignIn()
  }, [dispatch, navigate, t, triggerGetCurrentUser])

  if (failed) {
    return (
      <div
        role="alert"
        className="flex h-full min-h-full flex-col items-center justify-center gap-4 bg-background p-6 text-center"
      >
        <Typography variant="title">
          {t('auth.callbackErrorTitle', "We couldn't finish signing you in")}
        </Typography>
        <Typography variant="body" className="max-w-md text-muted-foreground">
          {t(
            'auth.callbackErrorDescription',
            'Something went wrong completing sign-in. Please try again.',
          )}
        </Typography>
        <Button asChild>
          <Link to={ROUTES.login}>{t('auth.backToLogin', 'Back to sign in')}</Link>
        </Button>
      </div>
    )
  }

  return (
    <output
      aria-label={t('common.loading', 'Loading...')}
      className="flex h-full min-h-full items-center justify-center bg-background"
    >
      <BrandLoader mode={mode} />
    </output>
  )
}
