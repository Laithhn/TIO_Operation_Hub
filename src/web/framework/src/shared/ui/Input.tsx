import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib'
import { FIELD_INTERACTION_CLASS } from './fieldStyles'

/**
 * `uiSize` uses the same "sm"/"md" keys and px values as Select's own `size` cva scale, so a
 * textbox and a dropdown placed anywhere in the app - now or in the future - render at
 * identical heights by construction, without either consumer having to hand-pick a matching
 * h-* override (see AppHeader's search Input + LanguageSwitch's Select, both size="sm").
 * Named `uiSize` rather than `size` because `<input>` already has a native `size` HTML
 * attribute (character-width, type `number`) that a same-named variant prop would collide with.
 */
export const inputVariants = cva(
  // An invalid entry is attention-high, not destructive - it's the attention-ladder vocabulary
  // (this control needs the user's attention), not the signal-colour vocabulary (a thing the
  // page shows is faulted). See CLAUDE.md's colour-vocabulary hard rule. The focus variant
  // is stated explicitly alongside the plain one so the invalid colour never gets replaced by
  // the focus treatment underneath it - states add up, they don't rank (same rule's
  // control-status half).
  // Focus only strengthens the border (FIELD_INTERACTION_CLASS) - no hover change, fill, ring or glow.
  [
    'flex w-full rounded-md text-sm placeholder:text-muted-foreground',
    FIELD_INTERACTION_CLASS,
    'disabled:cursor-not-allowed disabled:opacity-50',
    'aria-[invalid=true]:border-attention-high aria-[invalid=true]:focus-visible:border-attention-high',
  ].join(' '),
  {
    variants: {
      uiSize: {
        sm: 'h-7 px-3 py-1',
        md: 'h-10 px-3 py-2',
        // A single value read at a glance (a licence plate number): the display step of the type
        // scale. Input-only - Select has no counterpart, as no dropdown needs one.
        lg: 'h-16 px-4 py-2 text-3xl',
      },
    },
    defaultVariants: {
      uiSize: 'md',
    },
  },
)

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement>, VariantProps<typeof inputVariants> {
  invalid?: boolean
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid, uiSize, ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(inputVariants({ uiSize }), className)}
      {...props}
    />
  ),
)
Input.displayName = 'Input'
