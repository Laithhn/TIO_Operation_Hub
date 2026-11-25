import type { ReactNode } from 'react'
import { cn } from '@/shared/lib'
import { Card, CardContent } from './Card'

export interface FilterBarProps {
  children: ReactNode
  className?: string
}

/**
 * `Card` + `CardContent` wrapper for a page's top-of-list filter row - `flex flex-wrap
 * items-end gap-4` so each filter wraps onto its own full-width line on a narrow viewport
 * (wire each direct child's own className with `min-w-40 flex-1`, e.g. via `FormField`'s
 * `className` prop, or directly on a label-less control) and shares the row evenly once there's
 * room, instead of every filter carrying its own fixed `w-*`/mismatched `max-w-*`.
 * `items-end` (not `items-center`) so a trailing unlabelled action (e.g. a "Clear filters"
 * button) bottom-aligns with labeled fields above it rather than centering against their label
 * text; it's equivalent to `items-center` for a row with no labels at all.
 */
export function FilterBar({ children, className }: Readonly<FilterBarProps>) {
  return (
    <Card>
      <CardContent className={cn('flex flex-wrap items-end gap-4 pt-6', className)}>
        {children}
      </CardContent>
    </Card>
  )
}
