import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'

export interface SpinnerProps {
  className?: string
  size?: number
  /** Screen-reader name. Defaults to the shared `common.loading` text. */
  label?: string
}

// <output>, not role="status" on the icon: it carries the status-announcement semantics natively
// (Sonar S6819), the same way Skeleton does. `inline-flex` keeps the icon's own box in the flow,
// so the wrapper changes nothing visually.
export function Spinner({ className, size = 20, label }: Readonly<SpinnerProps>) {
  const { t } = useTranslation()
  return (
    <output
      aria-label={label ?? t('common.loading', 'Loading...')}
      className={cn('inline-flex', className)}
    >
      <Loader2
        aria-hidden
        className="animate-spin text-muted-foreground"
        width={size}
        height={size}
      />
    </output>
  )
}
