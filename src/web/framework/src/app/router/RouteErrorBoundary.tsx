import { useEffect } from 'react'
import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Button, Typography } from '@/shared/ui'
import { reportError } from '@/shared/lib'

/**
 * `errorElement` for each top-level route. Catches errors thrown during a
 * route's render/loader (e.g. a bug in a page component) - a plain React
 * ErrorBoundary can't catch these on its own once react-router owns the
 * render tree below it. AppProviders' ErrorBoundary still exists as the
 * outermost fallback for errors outside the router (e.g. during routing
 * setup itself).
 */
export function RouteErrorBoundary() {
  const { t } = useTranslation()
  const error = useRouteError()
  const message = isRouteErrorResponse(error) ? error.statusText : (error as Error)?.message

  useEffect(() => {
    reportError(error, { source: 'router' })
  }, [error])

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center">
      <Typography variant="headline">
        {t('common.somethingWentWrong', 'Something went wrong.')}
      </Typography>
      {message && <Typography variant="hint">{message}</Typography>}
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => window.location.reload()}>
          {t('common.reload', 'Reload')}
        </Button>
        <Button asChild>
          <Link to="/">{t('common.backToHome', 'Back to home')}</Link>
        </Button>
      </div>
    </div>
  )
}
