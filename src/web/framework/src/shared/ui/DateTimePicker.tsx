import * as React from 'react'
import { CalendarIcon, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'
import { TRIGGER_INTERACTION_CLASS } from './fieldStyles'
import { Button } from './Button'
import { Calendar } from './DatePicker'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'
import { Typography } from './Typography'

const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))
const MINUTES = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'))

export function formatDateTime(date: Date) {
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
}

function mergeDateTime(datePart: Date, hours: number, minutes: number) {
  const merged = new Date(datePart)
  merged.setHours(hours, minutes, 0, 0)
  return merged
}

export interface DateTimePickerLabels {
  placeholder: string
  hour: string
  minute: string
}

function useDefaultLabels(): DateTimePickerLabels {
  const { t } = useTranslation()
  return {
    placeholder: t('common.dateTimePicker.placeholder', 'Pick a date & time'),
    hour: t('common.dateTimePicker.hour', 'Hour'),
    minute: t('common.dateTimePicker.minute', 'Minute'),
  }
}

export interface DateTimePickerProps {
  value?: Date
  onChange?: (date: Date | undefined) => void
  labels?: Partial<DateTimePickerLabels>
  disabled?: boolean
  className?: string
}

/**
 * Single date + time popover: a `Calendar` for the date plus an hour/minute `Select` row for the
 * time-of-day, merged into one `Date`. Picking the date preserves whatever time-of-day is already
 * set (defaulting to the current time), and picking a time before any date preserves whatever date
 * is already set (defaulting to today) - see `mergeDateTime`.
 */
export function DateTimePicker({
  value,
  onChange,
  labels,
  disabled,
  className,
}: Readonly<DateTimePickerProps>) {
  const t = { ...useDefaultLabels(), ...labels }
  const [open, setOpen] = React.useState(false)

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) {
      onChange?.(undefined)
      return
    }
    const base = value ?? new Date()
    onChange?.(mergeDateTime(date, base.getHours(), base.getMinutes()))
  }

  const handleHourChange = (hour: string) => {
    const base = value ?? new Date()
    onChange?.(mergeDateTime(base, Number(hour), base.getMinutes()))
  }

  const handleMinuteChange = (minute: string) => {
    const base = value ?? new Date()
    onChange?.(mergeDateTime(base, base.getHours(), Number(minute)))
  }

  const hourValue = String((value ?? new Date()).getHours()).padStart(2, '0')
  const minuteValue = String((value ?? new Date()).getMinutes()).padStart(2, '0')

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
          {value ? formatDateTime(value) : t.placeholder}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        {/* defaultMonth: see DatePicker.tsx's Calendar usage for why this is needed - react-day-picker
            ignores `selected` when resolving its initial displayed month. */}
        <Calendar mode="single" selected={value} defaultMonth={value} onSelect={handleDateSelect} />
        <div className="flex items-center gap-2 border-t border-border p-3">
          <Clock className="size-4 shrink-0 text-muted-foreground" />
          <Select value={hourValue} onValueChange={handleHourChange}>
            <SelectTrigger size="sm" className="w-20" aria-label={t.hour}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {HOURS.map((hour) => (
                <SelectItem key={hour} value={hour}>
                  {hour}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Typography variant="body">:</Typography>
          <Select value={minuteValue} onValueChange={handleMinuteChange}>
            <SelectTrigger size="sm" className="w-20" aria-label={t.minute}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MINUTES.map((minute) => (
                <SelectItem key={minute} value={minute}>
                  {minute}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </PopoverContent>
    </Popover>
  )
}
