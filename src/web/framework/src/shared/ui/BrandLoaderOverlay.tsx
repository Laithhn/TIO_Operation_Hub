import { useTranslation } from 'react-i18next'
import { BrandLoader } from './BrandLoader'

export interface BrandLoaderOverlayProps {
  /** Same reason `BrandLoader` needs this - shared/ui can't call `useTheme()` itself (layer
   * direction), so the caller resolves the mode and passes it down. */
  mode: 'light' | 'dark'
}

/**
 * Centered `BrandLoader` over a light, translucent tint - layers on top of whatever the caller
 * renders behind it instead of replacing it, unlike `BrandLoaderScreen` (which owns the whole
 * surface). Intended for `AppLayout` to show over the destination page's own `Skeleton` during an
 * in-app page transition, so both loading signatures - the page-shaped preview and the brand
 * loader - are visible at once. Deliberately no `backdrop-blur`: this app's light theme keeps
 * `--background`/`--muted`/`--card` close in luminance by design, so a blur on top of a heavier
 * tint would wash the skeleton out to a flat blank area - a plain light tint keeps the skeleton
 * sharp and recognizable while still reading as "behind" the logo. The caller's content needs
 * `position: relative` (or similar) for this `absolute inset-0` to anchor to it rather than the
 * nearest positioned ancestor further up.
 */
export function BrandLoaderOverlay({ mode }: Readonly<BrandLoaderOverlayProps>) {
  const { t } = useTranslation()
  return (
    <output
      aria-label={t('common.loading', 'Loading...')}
      className="absolute inset-0 flex items-center justify-center bg-background/30"
    >
      <BrandLoader mode={mode} />
    </output>
  )
}
