import * as React from 'react'
import type { ReactNode } from 'react'
import { cn } from '@/shared/lib'
import { Typography } from './Typography'

export interface FormFieldProps {
  label: string
  /** Pairs the label with a focusable control via a real `<label htmlFor>` - pass the control's
   * `id`. Omit for controls with no single focusable input to target (e.g. `Combobox`,
   * `DatePicker`), which fall back to a plain `Typography variant="label"` instead. */
  htmlFor?: string
  /** Shown as an `attention-high` hint below the control (see CLAUDE.md's colour-vocabulary hard
   * rule - a wrong/missing entry needs the user's attention, it is not a fault of the control
   * itself). Takes priority over `edited` when both are set, matching the field's own status
   * model: an invalid value is a stronger statement than "this changed". */
  error?: string
  /** Marks the field as changed since it was loaded (ported from VtWebGuiFramework's control
   * status model, V1.16.3) - tints the label `attention` to say "notable, but uncritical" without
   * implying anything is wrong. Caller decides when to set it (typically once the user has
   * touched the field); `FormField` only renders the state. Ignored while `error` is set. */
  edited?: boolean
  className?: string
  children: ReactNode
}

/**
 * The `<div className="flex flex-col gap-1.5">` + label + control + optional error hint
 * scaffolding that would otherwise get copy-pasted onto every form field across the app -
 * extract usages into this rather than re-copying it.
 */
export function FormField({
  label,
  htmlFor,
  error,
  edited,
  className,
  children,
}: Readonly<FormFieldProps>) {
  // No htmlFor means the control has no single focusable input to target with a real <label> -
  // the Typography fallback below is purely visual, with no programmatic association, unless we
  // wire one up here. Auto-injecting aria-labelledby onto the single child (when it's a real
  // element, e.g. Combobox/DatePicker) covers every current and future FormField-wrapped control
  // without each call site needing its own aria-label.
  const labelId = React.useId()
  const wiredChildren =
    !htmlFor && React.isValidElement(children)
      ? React.cloneElement(children as React.ReactElement<{ 'aria-labelledby'?: string }>, {
          'aria-labelledby': labelId,
        })
      : children

  // error outranks edited, same priority the status model gives DISABLED/ERROR over EDITED.
  const isEdited = edited && !error
  const labelClassName = cn('text-sm font-normal', isEdited && 'text-attention')

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClassName}>
          {label}
        </label>
      ) : (
        <Typography
          variant="label"
          id={labelId}
          className={isEdited ? 'text-attention' : undefined}
        >
          {label}
        </Typography>
      )}
      {wiredChildren}
      {error && (
        <Typography variant="hint" className="text-attention-high">
          {error}
        </Typography>
      )}
    </div>
  )
}
