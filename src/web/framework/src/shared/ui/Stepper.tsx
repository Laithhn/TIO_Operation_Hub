import * as React from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/shared/lib'
import { Typography } from './Typography'

export interface StepperProps {
  pipeline: readonly string[]
  current: string | null | undefined
  /** Resolves a pipeline step key to its display label - callers own their own status
   * vocabulary/lookup, since `shared/ui` can't import from `entities` (FSD layer direction). */
  labelFor: (step: string) => string
}

/** Horizontal step-progress indicator - reach for this anywhere a page shows a status pipeline
 * (an order of stages a record moves through) instead of re-rolling the same
 * checkmark/current/upcoming markup per page. Purely presentational: `current` says which step is
 * active, everything before it renders done (checkmark), everything after renders upcoming. */
export function Stepper({ pipeline, current, labelFor }: Readonly<StepperProps>) {
  const currentIndex = pipeline.findIndex((step) => step.toLowerCase() === current?.toLowerCase())

  return (
    <div className="overflow-x-auto py-1">
      <div className="flex min-w-max items-center gap-2">
        {pipeline.map((step, index) => {
          const done = index < currentIndex
          const active = index === currentIndex
          return (
            <React.Fragment key={step}>
              {index > 0 && (
                <div className={cn('h-0.5 min-w-8 flex-1', done ? 'bg-primary' : 'bg-border')} />
              )}
              <div className="flex shrink-0 flex-col items-center gap-1.5">
                <div
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full text-xs font-bold',
                    done || active
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground',
                    active && 'ring-4 ring-primary/30',
                  )}
                >
                  {done ? <Check className="size-3.5" /> : index + 1}
                </div>
                <Typography
                  variant="hint"
                  className={cn(
                    'whitespace-nowrap text-center',
                    active && 'font-bold text-primary',
                    done && 'text-foreground',
                  )}
                >
                  {labelFor(step)}
                </Typography>
              </div>
            </React.Fragment>
          )
        })}
      </div>
    </div>
  )
}
