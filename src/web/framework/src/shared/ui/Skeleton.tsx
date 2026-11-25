import type { HTMLAttributes } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'

// <output>, not a div with role="status": it carries the status-announcement semantics natively
// (Sonar S6819 / this codebase's general preference for a semantic element over an ARIA role,
// same reasoning as MapLoadingIndicator below). `block` is required since <output> is inline by
// default, unlike a div.
export function Skeleton({ className, ...props }: HTMLAttributes<HTMLOutputElement>) {
  const { t } = useTranslation()
  return (
    <output
      aria-label={t('common.loading', 'Loading...')}
      className={cn('block animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  )
}
