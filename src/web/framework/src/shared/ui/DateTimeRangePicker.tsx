import * as React from 'react'
import type { DateRange } from 'react-day-picker'
import { CalendarIcon, Clock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'
import { TRIGGER_INTERACTION_CLASS } from './fieldStyles'
import { Button } from './Button'
import { Calendar } from './DatePicker'
import { formatDateTime } from './DateTimePicker'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'
import { Typography } from './Typography'

const HOURS = Array.from({ length: 24 }, (_, hour) => String(hour).padStart(2, '0'))
const MINUTES = Array.from({ length: 60 }, (_, minute) => String(minute).padStart(2, '0'))

function mergeDateTime(datePart: Date, hours: number, minutes: number) {
  const merged = new Date(datePart)
  merged.setHours(hours, minutes, 0, 0)
  return merged
}

export interface DateTimeRange {
  from?: Date
  to?: Date
}

export interface DateTimeRangePickerLabels {
  placeholder: string
  from: string
  to: string
  hour: string
  minute: string
}

function useDefaultLabels(): DateTimeRangePickerLabels {
  const { t } = useTranslation()
  return {
    placeholder: t('common.dateTimeRangePicker.placeholder', 'Pick a date & time range'),
    from: t('common.dateTimeRangePicker.from', 'From'),
    to: t('common.dateTimeRangePicker.to', 'To'),
    hour: t('common.dateTimePicker.hour', 'Hour'),
    minute: t('common.dateTimePicker.minute', 'Minute'),
  }
}

export interface DateTimeRangePickerProps {
  value?: DateTimeRange
  onChange?: (range: DateTimeRange) => void
  labels?: Partial<DateTimeRangePickerLabels>
  disabled?: boolean
  className?: string
}

/**
 * From/To date + time range popover: a single range-mode `Calendar` for the two dates, plus one
 * hour/minute `Select` row per end for the time-of-day - same merge behavior as `DateTimePicker`
 * (picking a date preserves that end's existing time-of-day, defaulting to the current time).
 */
export function DateTimeRangePicker({
  value,
  onChange,
  labels,
  disabled,
  className,
}: Readonly<DateTimeRangePickerProps>) {
  const t = { ...useDefaultLabels(), ...labels }
  const [open, setOpen] = React.useState(false)

  const handleRangeSelect = (range: DateRange | undefined) => {
    const now = new Date()
    const nextFrom = range?.from
      ? mergeDateTime(
          range.from,
          value?.from?.getHours() ?? now.getHours(),
          value?.from?.getMinutes() ?? now.getMinutes(),
        )
      : undefined
    const nextTo = range?.to
      ? mergeDateTime(
          range.to,
          value?.to?.getHours() ?? now.getHours(),
          value?.to?.getMinutes() ?? now.getMinutes(),
        )
      : undefined
    onChange?.({ from: nextFrom, to: nextTo })
  }

  const handleFromHourChange = (hour: string) => {
    const base = value?.from ?? new Date()
    onChange?.({ ...value, from: mergeDateTime(base, Number(hour), base.getMinutes()) })
  }

  const handleFromMinuteChange = (minute: string) => {
    const base = value?.from ?? new Date()
    onChange?.({ ...value, from: mergeDateTime(base, base.getHours(), Number(minute)) })
  }

  const handleToHourChange = (hour: string) => {
    const base = value?.to ?? new Date()
    onChange?.({ ...value, to: mergeDateTime(base, Number(hour), base.getMinutes()) })
  }

  const handleToMinuteChange = (minute: string) => {
    const base = value?.to ?? new Date()
    onChange?.({ ...value, to: mergeDateTime(base, base.getHours(), Number(minute)) })
  }

  const fromHourValue = String((value?.from ?? new Date()).getHours()).padStart(2, '0')
  const fromMinuteValue = String((value?.from ?? new Date()).getMinutes()).padStart(2, '0')
  const toHourValue = String((value?.to ?? new Date()).getHours()).padStart(2, '0')
  const toMinuteValue = String((value?.to ?? new Date()).getMinutes()).padStart(2, '0')

  const triggerLabel = value?.from
    ? `${formatDateTime(value.from)} → ${value.to ? formatDateTime(value.to) : '...'}`
    : t.placeholder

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
            !value?.from && 'text-muted-foreground',
            className,
          )}
        >
          <CalendarIcon />
          {/* min-w-0: a flex child's default min-width is `auto` (its content size), which
              overrides `truncate`'s `overflow: hidden` and lets a long from -> to range push the
              trigger wider than its container instead of ellipsizing. */}
          <span className="min-w-0 truncate">{triggerLabel}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar
          mode="range"
          selected={value ? { from: value.from, to: value.to } : undefined}
          // defaultMonth: see DatePicker.tsx's Calendar usage for why this is needed -
          // react-day-picker ignores `selected` when resolving its initial displayed month.
          defaultMonth={value?.from}
          onSelect={handleRangeSelect}
          numberOfMonths={2}
        />
        <div className="flex flex-col gap-2 border-t border-border p-3">
          <div className="flex items-center gap-2">
            <Clock className="size-4 shrink-0 text-muted-foreground" />
            <Typography variant="hint" className="w-10">
              {t.from}
            </Typography>
            <Select value={fromHourValue} onValueChange={handleFromHourChange}>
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
            <Select value={fromMinuteValue} onValueChange={handleFromMinuteChange}>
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
          <div className="flex items-center gap-2">
            <Clock className="size-4 shrink-0 text-muted-foreground" />
            <Typography variant="hint" className="w-10">
              {t.to}
            </Typography>
            <Select value={toHourValue} onValueChange={handleToHourChange}>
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
            <Select value={toMinuteValue} onValueChange={handleToMinuteChange}>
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
        </div>
      </PopoverContent>
    </Popover>
  )
}
