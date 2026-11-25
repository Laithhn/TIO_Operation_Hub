import { cn } from '@/shared/lib'
import { BrandLogo } from './BrandLogo'

export interface BrandLoaderProps {
  /** Same reason `BrandLogo` needs this - shared/ui can't call `useTheme()` itself (layer
   * direction), so the caller resolves the mode and passes it down. */
  mode: 'light' | 'dark'
  /** Outer ring diameter in px - the inner ring and logo scale proportionally. Defaults to 80,
   * the Vitip.One.UI reference size. */
  size?: number
  className?: string
}

/**
 * Two counter-rotating rings around a glowing pulsing logo - the app's loading signature, ported
 * from Vitip.One.UI's page-transition loader (`app/providers/page-loader.tsx`) and recolored to
 * this app's `--primary` token instead of its hardcoded cyan/teal hex pair (see the
 * `auth-loader-*` keyframes in theme.css). Used by `AuthBootstrapSkeleton` (the app-wide
 * session-check loader) and `MapLoadingIndicator` (any map surface's loading state), so every
 * "we don't know what to show yet" moment in the app looks the same.
 */
export function BrandLoader({ mode, size = 80, className }: Readonly<BrandLoaderProps>) {
  const innerSize = size * 0.75
  const logoSize = size * 0.45
  return (
    <div
      className={cn('relative flex items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <span
        aria-hidden
        style={{
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: '50%',
          border: '2px solid color-mix(in srgb, var(--primary) 12%, transparent)',
          borderTopColor: 'var(--primary)',
          animation: 'auth-loader-spin-cw 800ms linear infinite',
        }}
      />
      <span
        aria-hidden
        style={{
          position: 'absolute',
          width: innerSize,
          height: innerSize,
          borderRadius: '50%',
          border: '2px solid color-mix(in srgb, var(--primary) 8%, transparent)',
          borderBottomColor: 'color-mix(in srgb, var(--primary) 70%, transparent)',
          animation: 'auth-loader-spin-ccw 1100ms linear infinite',
        }}
      />
      <BrandLogo
        mode={mode}
        className="relative"
        style={{
          width: logoSize,
          height: logoSize,
          animation: 'auth-loader-glow 1.6s ease-in-out infinite',
        }}
      />
    </div>
  )
}
