import * as React from 'react'
import { cn } from '@/shared/lib'

export type FloatingPanelProps = React.HTMLAttributes<HTMLDivElement>

/**
 * The translucent "glass" panel used for controls floating over a map or other
 * full-bleed surface (the home dashboard's overlay cards, ported from
 * Vitip.One.UI's `bg-card/95 backdrop-blur` panels). Unlike `Card` (an opaque
 * in-flow content surface), this is for chrome layered ON TOP of content -
 * reach for it for any future map/video overlay instead of re-rolling the
 * blur/border/shadow recipe per page.
 */
export function FloatingPanel({ className, ...props }: Readonly<FloatingPanelProps>) {
  return (
    <div
      className={cn(
        'rounded-lg border border-primary/20 bg-card/95 shadow-lg backdrop-blur-md',
        className,
      )}
      {...props}
    />
  )
}
