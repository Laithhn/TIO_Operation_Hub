import type { ReactNode } from 'react'
import { cn } from '@/shared/lib'

export interface StatItemProps {
  /** Headline figure. Compact big numbers at the call site (1284 -> "1.3K") and let the
   * font's default proportional figures render it - no `tabular-nums` on standalone stats
   * (that's for columns that must align vertically, per the dataviz stat-tile contract). */
  value: ReactNode
  /** Sentence-case label, no trailing colon. */
  label: ReactNode
  /** Optional leading icon element. The ICON carries any accent/status color
   * (e.g. <Activity className="h-4 w-4 text-success" />) - the value and label always
   * wear plain text tokens, never a series/status color. */
  icon?: ReactNode
  className?: string
}

/**
 * KPI stat tile: icon + value + label, centered. The composable unit behind the
 * home dashboard's System Overview and Site Details grids - reach for this (in a
 * `grid grid-cols-*` wrapper) anywhere a page shows a small figure with a caption,
 * instead of re-rolling the value/label markup per page.
 */
export function StatItem({ value, label, icon, className }: Readonly<StatItemProps>) {
  return (
    <div className={cn('text-center', className)}>
      <div className="mb-1 flex items-center justify-center gap-1">
        {icon}
        <span className="text-lg font-bold text-foreground">{value}</span>
      </div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  )
}
