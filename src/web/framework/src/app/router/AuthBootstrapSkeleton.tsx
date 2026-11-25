import { useTranslation } from 'react-i18next'
import { BrandLoader } from '@/shared/ui'
import { useTheme } from '@/features/theme-toggle'

/**
 * Shown by ProtectedRoute/CatchAllRoute while useAuthBootstrap's session
 * check (see AppProviders) is still in flight - i.e. status === 'loading'.
 * Deliberately generic (not a per-page skeleton): at this point we don't yet
 * know whether the user is authenticated, so we don't know which page
 * chrome (login vs. app shell) is even correct to show yet - it can't
 * meaningfully preview a specific destination, so it previews the brand
 * instead, via the shared `BrandLoader` (see its doc comment) - the same
 * loading signature `MapLoadingIndicator` uses for any map surface.
 */
export function AuthBootstrapSkeleton() {
  const { mode } = useTheme()
  const { t } = useTranslation()
  return (
    <div
      role="status"
      aria-label={t('common.loading', 'Loading...')}
      className="flex h-full items-center justify-center bg-background"
    >
      <BrandLoader mode={mode} />
    </div>
  )
}
