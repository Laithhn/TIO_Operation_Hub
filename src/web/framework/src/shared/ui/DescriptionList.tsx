import * as React from 'react'
import { cn } from '@/shared/lib'

export interface DescriptionListItem {
  /** Stable row key - falls back to array index when omitted. */
  id?: string
  label: React.ReactNode
  value: React.ReactNode
  valueClassName?: string
}

export interface DescriptionListProps extends React.HTMLAttributes<HTMLDListElement> {
  items: DescriptionListItem[]
}

/**
 * Read-only key/value record view (label on the leading side, value on the trailing side, rows
 * separated by a hairline divider) - e.g. a person/record detail panel. Uses logical
 * `text-start`/`text-end`, not `text-left`/`text-right`, so it mirrors correctly in Arabic RTL.
 */
export function DescriptionList({ items, className, ...props }: Readonly<DescriptionListProps>) {
  return (
    <dl className={cn('divide-y divide-border', className)} {...props}>
      {items.map((item, index) => (
        <div key={item.id ?? index} className="flex items-start justify-between gap-4 py-3 text-sm">
          <dt className="shrink-0 font-semibold text-foreground">{item.label}</dt>
          <dd
            className={cn(
              'min-w-0 flex-1 break-words text-end text-muted-foreground',
              item.valueClassName,
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  )
}
