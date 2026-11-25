import * as React from 'react'
import { cn } from '@/shared/lib'
import { FIELD_INTERACTION_CLASS } from './fieldStyles'

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        'flex min-h-20 w-full rounded-md px-3 py-2 text-sm',
        'placeholder:text-muted-foreground',
        FIELD_INTERACTION_CLASS,
        'disabled:cursor-not-allowed disabled:opacity-50',
        // attention-high, not destructive - see CLAUDE.md's colour-vocabulary hard rule
        // (an invalid entry needs the user's attention; the control itself is in no fault state).
        'aria-[invalid=true]:border-attention-high aria-[invalid=true]:focus-visible:border-attention-high',
        className,
      )}
      {...props}
    />
  ),
)
Textarea.displayName = 'Textarea'
