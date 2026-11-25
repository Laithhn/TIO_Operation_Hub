import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, type Location } from 'react-router'
import {
  BrandLoader,
  BrandLogo,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Typography,
} from '@/shared/ui'
import { brand, env, ROUTES } from '@/shared/config'
import { useLoginRedirect } from '../model/useLoginRedirect'

export interface LoginRedirectProps {
  mode: 'light' | 'dark'
}

/**
 * Replaces the old email/password LoginForm - there's no local credential form any more, the
 * whole point of the OIDC redirect flow.
 *
 * Under AUTH_MODE=keycloak this auto-starts the sign-in redirect on mount (the SSO
 * "login-required" pattern): tokens are in-memory only, so every hard reload lands here with no
 * session, and stopping to ask for a button click would turn each refresh into a manual step.
 * While that redirect is in flight it renders a centered BrandLoader instead of the login card -
 * the same loading signature AuthBootstrapSkeleton and AuthCallbackRoute show on either side of
 * it, so a refresh reads as one continuous loading state rather than flashing a login page the
 * user never interacts with. With the Keycloak SSO cookie still alive the whole round-trip is
 * invisible; only a genuinely signed-out user ends up on Keycloak's own login form. The auto
 * fire is once-per-mount, and a failure drops back to the card with the error text + manual
 * button - never a redirect loop. Under AUTH_MODE=mock the card stays click-to-sign-in, which
 * keeps /login a real, scannable page for the accessibility/theme/RTL e2e checks - see
 * e2e/accessibility.spec.ts's dark/light/RTL login-page tests.
 */
export function LoginRedirect({ mode }: Readonly<LoginRedirectProps>) {
  const { t } = useTranslation()
  const location = useLocation()
  const { login, isRedirecting, error } = useLoginRedirect()
  // ProtectedRoute saves the page it bounced the user away from (state={{ from: location }}) - a
  // deep link opened while logged out must land back on that page after signing in.
  const from = (location.state as { from?: Location } | null)?.from?.pathname ?? ROUTES.home

  const autoStart = env.authMode === 'keycloak'
  const autoStarted = useRef(false)
  useEffect(() => {
    if (!autoStart || autoStarted.current) return
    autoStarted.current = true
    void login(from)
    // `login` is recreated per render (plain function in useLoginRedirect); the ref guard makes
    // this effect once-per-mount regardless, so depending on `from` alone is deliberate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoStart, from])

  if (autoStart && error === null) {
    // Transparent on purpose (unlike BrandLoaderScreen's opaque full-surface wrapper): the loader
    // floats over the login page's existing decorated background, already centered by its parent.
    return (
      <output aria-label={t('auth.signingIn', 'Signing in...')}>
        <BrandLoader mode={mode} />
      </output>
    )
  }

  return (
    <Card className="relative z-10 w-full max-w-md overflow-hidden border-primary/30 bg-card/90 shadow-2xl shadow-primary/20 backdrop-blur-md">
      <CardHeader className="items-center text-center">
        <div className="mb-2 flex size-16 items-center justify-center rounded-full bg-background/80 shadow-lg shadow-primary/20">
          <BrandLogo mode={mode} className="h-9 w-auto" />
        </div>
        {/* Fixed brand constant, not translated - single-sourced from shared/config's brand */}
        <CardTitle className="bg-gradient-to-r from-foreground via-primary to-foreground bg-clip-text text-2xl font-bold tracking-wide text-transparent">
          {brand.loginTitle}
        </CardTitle>
        <CardDescription className="text-sm tracking-wider">
          {t('auth.tagline', 'Advanced Security Operations Platform')}
        </CardDescription>
        <div className="h-px w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Typography variant="body" className="text-center text-muted-foreground">
          {t(
            'auth.description',
            "Continue to your organization's sign-in page to access ViTIP.One.",
          )}
        </Typography>
        {error !== null && (
          <Typography variant="hint" className="text-center text-destructive">
            {t('auth.loginError', "We couldn't start the sign-in process. Please try again.")}
          </Typography>
        )}
        <Button
          type="button"
          disabled={isRedirecting}
          onClick={() => void login(from)}
          className="h-11 shadow-lg shadow-primary/30 transition-all hover:shadow-xl hover:shadow-primary/40"
        >
          <span className="flex size-6 items-center justify-center rounded-full bg-white">
            <BrandLogo mode="light" alt="" className="h-3.5 w-auto" />
          </span>
          {isRedirecting ? t('auth.signingIn', 'Signing in...') : t('auth.signIn', 'Sign in')}
        </Button>
      </CardContent>
    </Card>
  )
}
