import * as React from 'react'
import {
  DayPicker,
  getDefaultClassNames,
  type DayPickerProps,
  type DropdownProps,
} from 'react-day-picker'
import { useDirection } from '@radix-ui/react-direction'
import { CalendarIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'
import { TRIGGER_INTERACTION_CLASS } from './fieldStyles'
import { Button } from './Button'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'

/**
 * A native `<select>`'s open dropdown list can't be themed via CSS - its popup is rendered by
 * the OS, not the page - so even with `color-scheme` declared (see `theme.css`), long lists like
 * the year dropdown below fell back to an unstyled native popup (white background, invisible
 * inherited-white option text) on at least Windows Chromium. Overriding react-day-picker's
 * `Dropdown` component with our own themed `Select` (Radix, fully in-DOM) sidesteps native-popup
 * rendering entirely instead of fighting it.
 */
function CalendarDropdown({
  options = [],
  value,
  onChange,
  disabled,
  className,
  'aria-label': ariaLabel,
}: Readonly<DropdownProps>) {
  return (
    <Select
      value={String(value)}
      onValueChange={(next) =>
        onChange?.({ target: { value: next } } as React.ChangeEvent<HTMLSelectElement>)
      }
      disabled={disabled}
    >
      <SelectTrigger
        size="sm"
        className={cn(
          'h-7 w-auto gap-1 border-none bg-transparent px-2 font-semibold shadow-none',
          className,
        )}
        aria-label={ariaLabel}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-64">
        {options.map((option) => (
          <SelectItem key={option.value} value={String(option.value)} disabled={option.disabled}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * `captionLayout` defaults to month/year dropdowns (rather than react-day-picker's plain
 * prev/next-only "label" default) so jumping to a far-off year - e.g. 2019 - takes one click
 * instead of dozens of "previous month" clicks. `startMonth`/`endMonth` default to a 100-year
 * back / 10-year forward window so the year dropdown has a sensible bounded range; either can
 * still be overridden per call site via props.
 *
 * `dir` defaults to the app's ambient direction (`useDirection`, from the same
 * `@radix-ui/react-direction` `DirectionProvider` every Radix primitive already reads - see
 * `AppProviders.tsx`) rather than react-day-picker's own default of "ltr". DayPicker isn't a
 * Radix primitive so it never picks this up on its own; without it, the prev/next chevrons kept
 * pointing their LTR direction even though RTL layout had already swapped which side they sit
 * on, so "next month" visually pointed backwards in Arabic.
 */
export function Calendar({
  className,
  classNames,
  captionLayout = 'dropdown',
  startMonth,
  endMonth,
  dir,
  components,
  ...props
}: Readonly<DayPickerProps>) {
  const defaults = getDefaultClassNames()
  const today = new Date()
  const direction = useDirection(dir === 'rtl' ? 'rtl' : dir === 'ltr' ? 'ltr' : undefined)
  return (
    <DayPicker
      dir={direction}
      captionLayout={captionLayout}
      startMonth={startMonth ?? new Date(today.getFullYear() - 100, 0, 1)}
      endMonth={endMonth ?? new Date(today.getFullYear() + 10, 11, 31)}
      className={cn('p-3', className)}
      classNames={{
        ...defaults,
        selected: cn(defaults.selected, 'bg-primary! text-primary-foreground! rounded-md!'),
        today: cn(defaults.today, 'font-bold text-accent'),
        outside: cn(defaults.outside, 'text-muted-foreground opacity-50'),
        disabled: cn(defaults.disabled, 'opacity-40'),
        ...classNames,
      }}
      components={{ Dropdown: CalendarDropdown, ...components }}
      {...props}
    />
  )
}

export interface DatePickerProps {
  value?: Date
  onChange?: (date: Date | undefined) => void
  placeholder?: string
  disabled?: boolean
  className?: string
}

export function DatePicker({
  value,
  onChange,
  placeholder,
  disabled,
  className,
}: Readonly<DatePickerProps>) {
  const { t } = useTranslation()
  const [open, setOpen] = React.useState(false)
  const placeholderText = placeholder ?? t('common.datePicker.placeholder', 'Pick a date')

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          disabled={disabled}
          className={cn(
            'w-full justify-start font-normal',
            // Looks like the other form fields, not an outline button: no hover fill and no
            // accent focus ring - only the border strengthens (see fieldStyles).
            TRIGGER_INTERACTION_CLASS,
            'hover:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0',
            !value && 'text-muted-foreground',
            className,
          )}
        >
          <CalendarIcon />
          {value ? value.toLocaleDateString() : placeholderText}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="single"
          selected={value}
          // react-day-picker resolves its initial displayed month as
          // `month || defaultMonth || today` and deliberately ignores `selected` - without this,
          // opening a picker that already holds a date lands on the current month instead of the
          // one being edited.
          defaultMonth={value}
          onSelect={(date) => {
            onChange?.(date)
            setOpen(false)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
