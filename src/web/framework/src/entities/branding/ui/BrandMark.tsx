import type { CSSProperties } from 'react'
import { BrandLogo } from '@/shared/ui'
import { useBranding } from '../lib/useBranding'

/**
 * The mark in the header's centre circle (and the floating nav's button): the organisation's own
 * centre logo once one is published, otherwise the product logo.
 */
export function BrandMark({
  className,
  style,
}: Readonly<{ className?: string; style?: CSSProperties }>) {
  const centreLogo = useBranding()?.centreLogo
  if (centreLogo) {
    return (
      <img src={centreLogo} alt="" className={`object-contain ${className ?? ''}`} style={style} />
    )
  }
  return <BrandLogo mode="dark" alt="" className={className} style={style} />
}
