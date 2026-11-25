import * as React from 'react'
import { Check } from 'lucide-react'
import { cn } from '@/shared/lib'

export interface CheckboxProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'onChange' | 'value'
> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

export const Checkbox = React.forwardRef<HTMLInputElement, CheckboxProps>(
  ({ checked, onCheckedChange, disabled, className, ...props }, ref) => {
    return (
      <span className="relative inline-flex size-4 shrink-0 items-center justify-center">
        <input
          ref={ref}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onCheckedChange(event.target.checked)}
          className={cn(
            // border-2 + `muted-foreground`, not the 1px `input` border every text field uses:
            // `--input` is a near-white lavender, which reads fine as the edge of a full-width
            // field but leaves a bare 16px box practically invisible against a card/table row.
            'peer size-4 shrink-0 cursor-pointer appearance-none rounded-sm border-2 border-muted-foreground bg-transparent',
            'checked:border-primary checked:bg-primary',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
          {...props}
        />
        <Check className="pointer-events-none invisible absolute size-3 text-primary-foreground peer-checked:visible" />
      </span>
    )
  },
)
Checkbox.displayName = 'Checkbox'
