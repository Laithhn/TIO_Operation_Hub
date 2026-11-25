import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'
import { BrandLoader } from './BrandLoader'

export interface MapLoadingIndicatorProps {
  /** Same reason `BrandLoader`/`BrandLogo` need this - shared/ui can't call `useTheme()` itself
   * (layer direction), so the caller resolves the mode and passes it down. */
  mode: 'light' | 'dark'
  className?: string
}

/**
 * Full-bleed loading placeholder for a map surface - the same `BrandLoader` signature
 * (`AuthBootstrapSkeleton` uses it too) over a soft radial `--primary` glow, so every loading
 * moment in the app looks the same. Deliberately the same component wherever a map is loading -
 * `Map3DView`'s `fallback` overlay (covers both its chunk load and its style/tile load, see that
 * prop's doc comment) and the home dashboard's route-level `Skeleton` (its map area) both render
 * this, so the page never visibly swaps from one loading treatment to a different one before the
 * real map appears.
 */
export function MapLoadingIndicator({ mode, className }: Readonly<MapLoadingIndicatorProps>) {
  const { t } = useTranslation()
  return (
    <div
      className={cn(
        'relative flex h-full w-full items-center justify-center overflow-hidden bg-background',
        className,
      )}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, color-mix(in srgb, var(--primary) 12%, transparent), transparent 60%)',
        }}
      />
      {/* <output>, not a div with role="status" - see Skeleton's own comment for the same
          semantic-element-over-ARIA-role reasoning (Sonar S6819). */}
      <output aria-label={t('common.loading', 'Loading...')} className="relative">
        <BrandLoader mode={mode} size={64} />
      </output>
    </div>
  )
}
