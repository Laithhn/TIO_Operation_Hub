import { cn } from '@/shared/lib'

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical'
  className?: string
}

export function Divider({ orientation = 'horizontal', className }: Readonly<DividerProps>) {
  return (
    // <hr>, not a div with role="separator" - it carries the separator semantics natively (same
    // semantic-element-over-ARIA-role reasoning as Skeleton/MapLoadingIndicator's <output>).
    // `border-0` strips the UA stylesheet's own default border so only `bg-border` paints it.
    <hr
      aria-orientation={orientation}
      className={cn(
        'border-0 bg-border',
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className,
      )}
    />
  )
}
