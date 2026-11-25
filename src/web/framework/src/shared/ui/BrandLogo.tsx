import type { CSSProperties } from 'react'
import logoWhite from '@/shared/static/images/vitronic-logo-white.svg'
import logoBlue from '@/shared/static/images/vitronic-logo-blue.svg'
import { brand } from '@/shared/config'

export interface BrandLogoProps {
  /** Which theme this logo instance is rendered against - picks the matching contrast variant. */
  mode: 'light' | 'dark'
  className?: string
  alt?: string
  /** For animated instances (e.g. FloatingNavMenu's rotating trigger logo). */
  style?: CSSProperties
}

/**
 * The vitronic logo ships as two pre-made contrast variants (white-on-transparent for dark
 * backgrounds, navy/blue for light ones) rather than one logo recolored via CSS - swap between
 * them here so AppHeader and LoginRedirect don't each duplicate the same `mode === 'dark' ? ... : ...`.
 */
export function BrandLogo({
  mode,
  className,
  alt = brand.productName,
  style,
}: Readonly<BrandLogoProps>) {
  return (
    <img
      src={mode === 'dark' ? logoWhite : logoBlue}
      alt={alt}
      className={className}
      style={style}
    />
  )
}
