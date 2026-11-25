import * as React from 'react'
import { cn } from '@/shared/lib'

// Hand-rolled on native <input type="radio"> rather than @radix-ui/react-radio-group - this
// framework already has the same precedent for Checkbox/Switch (neither is Radix-backed either),
// and a native radio group needs no focus-trap/roving-tabindex logic Radix would add value for.
// A group of native radios sharing one `name` already gets correct keyboard arrow-key navigation
// and screen-reader grouping for free from the browser.

interface RadioGroupContextValue {
  name: string
  value: string | undefined
  onValueChange: (value: string) => void
  disabled?: boolean
}

const RadioGroupContext = React.createContext<RadioGroupContextValue | null>(null)

export interface RadioGroupProps {
  name: string
  value: string | undefined
  onValueChange: (value: string) => void
  disabled?: boolean
  className?: string
  children: React.ReactNode
  'aria-label'?: string
  'aria-labelledby'?: string
}

/** A group of mutually-exclusive radio options. Compose with `<RadioGroupItem>` children. */
export function RadioGroup({
  name,
  value,
  onValueChange,
  disabled,
  className,
  children,
  ...ariaProps
}: Readonly<RadioGroupProps>) {
  const contextValue = React.useMemo(
    () => ({ name, value, onValueChange, disabled }),
    [name, value, onValueChange, disabled],
  )

  return (
    <RadioGroupContext.Provider value={contextValue}>
      <div role="radiogroup" className={cn('flex flex-col gap-2', className)} {...ariaProps}>
        {children}
      </div>
    </RadioGroupContext.Provider>
  )
}

export interface RadioGroupItemProps {
  value: string
  id: string
  disabled?: boolean
  className?: string
  /** The visible label text, rendered next to the radio dot. */
  children: React.ReactNode
}

export function RadioGroupItem({
  value,
  id,
  disabled,
  className,
  children,
}: Readonly<RadioGroupItemProps>) {
  const context = React.useContext(RadioGroupContext)
  if (!context) {
    throw new Error('RadioGroupItem must be rendered inside a RadioGroup')
  }

  const isDisabled = disabled ?? context.disabled
  const isChecked = context.value === value

  return (
    <label
      htmlFor={id}
      className={cn(
        'flex cursor-pointer items-center gap-2',
        isDisabled && 'cursor-not-allowed opacity-50',
        className,
      )}
    >
      <span className="relative inline-flex size-4 shrink-0 items-center justify-center">
        <input
          id={id}
          type="radio"
          name={context.name}
          value={value}
          checked={isChecked}
          disabled={isDisabled}
          onChange={() => context.onValueChange(value)}
          className={cn(
            // Same border treatment as Checkbox - see its own comment for why not the 1px
            // `input` border every text field uses.
            'peer size-4 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-muted-foreground bg-transparent',
            'checked:border-primary',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'disabled:cursor-not-allowed',
          )}
        />
        <span className="pointer-events-none invisible absolute size-2 rounded-full bg-primary peer-checked:visible" />
      </span>
      <span className="text-sm">{children}</span>
    </label>
  )
}
