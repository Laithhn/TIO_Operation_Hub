import { useTranslation } from 'react-i18next'
import { BrandLoader } from './BrandLoader'

export interface BrandLoaderScreenProps {
  /** Same reason `BrandLoader` needs this - shared/ui can't call `useTheme()` itself (layer
   * direction), so the caller resolves the mode and passes it down. */
  mode: 'light' | 'dark'
}

/**
 * Fills its container with a centered `BrandLoader` - the shared shape behind every "we don't
 * know what to show yet" moment that covers a whole surface (not just a spot loading state),
 * extracted from `AuthBootstrapSkeleton`'s inline markup so any future full-surface loading
 * state renders identically instead of re-implementing the same wrapper.
 */
export function BrandLoaderScreen({ mode }: Readonly<BrandLoaderScreenProps>) {
  const { t } = useTranslation()
  return (
    <output
      aria-label={t('common.loading', 'Loading...')}
      className="flex h-full items-center justify-center bg-background"
    >
      <BrandLoader mode={mode} />
    </output>
  )
}
