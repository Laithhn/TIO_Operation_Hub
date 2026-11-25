import * as React from 'react'
import { cn } from '@/shared/lib'

export interface SwitchProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange' | 'value'
> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, onCheckedChange, disabled, className, ...props }, ref) => {
    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
          'disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'bg-success' : 'bg-input',
          className,
        )}
        {...props}
      >
        <span
          className={cn(
            'inline-block size-4 translate-x-0.5 rounded-full bg-background shadow transition-transform rtl:-translate-x-0.5',
            checked && 'translate-x-4 rtl:-translate-x-4',
          )}
        />
      </button>
    )
  },
)
Switch.displayName = 'Switch'
