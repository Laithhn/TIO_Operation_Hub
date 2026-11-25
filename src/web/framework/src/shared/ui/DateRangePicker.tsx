import * as React from 'react'
import type { DateRange } from 'react-day-picker'
import { CalendarIcon, ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'
import { Badge } from './Badge'
import { Button } from './Button'
import { Calendar } from './DatePicker'
import { Divider } from './Divider'
import {
  computeRange,
  formatRangeDate,
  matchPreset,
  PRESET_ORDER,
  type PresetKey,
} from './dateRangePresets'
import { inputVariants } from './Input'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { Typography } from './Typography'

export interface DateRangePickerLabels {
  ariaLabel: string
  allTime: string
  startDate: string
  endDate: string
  cancel: string
  apply: string
  presets: Record<PresetKey, string>
}

// Shared by the "All time" row and every preset below it. `focus-visible:` (not `focus:`): these
// are plain buttons the user tabs to, so the ring should only show for keyboard focus - unlike a
// Radix menu row, whose highlight follows programmatic focus.
const PRESET_BUTTON_CLASS =
  'px-4 py-2 text-start text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'

function useDefaultLabels(): DateRangePickerLabels {
  const { t } = useTranslation()
  const k = 'common.dateRangePicker'
  return {
    ariaLabel: t(`${k}.ariaLabel`, 'Date range filter'),
    allTime: t(`${k}.presets.allTime`, 'All time'),
    startDate: t(`${k}.startDate`, 'Start date'),
    endDate: t(`${k}.endDate`, 'End date'),
    cancel: t('common.cancel', 'Cancel'),
    apply: t(`${k}.apply`, 'Apply'),
    presets: {
      allTime: t(`${k}.presets.allTime`, 'All time'),
      custom: t(`${k}.presets.custom`, 'Custom'),
      today: t(`${k}.presets.today`, 'Today'),
      yesterday: t(`${k}.presets.yesterday`, 'Yesterday'),
      thisWeek: t(`${k}.presets.thisWeek`, 'This week (Sun-Today)'),
      last7: t(`${k}.presets.last7`, 'Last 7 days'),
      lastWeek: t(`${k}.presets.lastWeek`, 'Last week (Sun-Sat)'),
      last28: t(`${k}.presets.last28`, 'Last 28 days'),
      last30: t(`${k}.presets.last30`, 'Last 30 days'),
      thisMonth: t(`${k}.presets.thisMonth`, 'This month'),
      lastMonth: t(`${k}.presets.lastMonth`, 'Last month'),
      last90: t(`${k}.presets.last90`, 'Last 90 days'),
      quarterToDate: t(`${k}.presets.quarterToDate`, 'Quarter to date'),
      thisYear: t(`${k}.presets.thisYear`, 'This year (Jan-Today)'),
    },
  }
}

function formatTriggerRangeText(range: DateRange | undefined): string | undefined {
  if (!range?.from) {
    return undefined
  }
  if (!range.to || range.to.getTime() === range.from.getTime()) {
    return formatRangeDate(range.from)
  }
  return `${formatRangeDate(range.from)} – ${formatRangeDate(range.to)}`
}

export interface DateRangePickerProps {
  value?: DateRange
  onChange?: (range: DateRange) => void
  labels?: Partial<Omit<DateRangePickerLabels, 'presets'>> & {
    presets?: Partial<Record<PresetKey, string>>
  }
  disabled?: boolean
  className?: string
}

/**
 * Google Analytics-style date range control: a trigger button (preset name + formatted range)
 * opening a popover with a preset list on the left and a two-month range calendar (plus read-only
 * Start/End date display boxes synced from calendar clicks - not freeform-typeable) on the right.
 * Selections are staged locally and only committed via `onChange` when Apply is clicked - Cancel
 * and outside-click/Escape both discard the staged change. Because `mode="range"` on the
 * underlying `Calendar` can never produce `from > to` (a second click before the first always
 * restarts the range), there is no reversed-range state to guard against here.
 */
export function DateRangePicker({
  value,
  onChange,
  labels,
  disabled,
  className,
}: Readonly<DateRangePickerProps>) {
  const defaults = useDefaultLabels()
  const t: DateRangePickerLabels = {
    ...defaults,
    ...labels,
    presets: { ...defaults.presets, ...labels?.presets },
  }
  const [open, setOpen] = React.useState(false)
  const [staged, setStaged] = React.useState<DateRange | undefined>(value)
  const today = new Date()
  // Anchors the two-month calendar at [previous month, current month] rather than
  // react-day-picker's own default of [current, next] - matches the reference design (previous
  // month on top, today's month with today itself at the bottom), and makes sense for a range
  // picker that only ever selects past/current dates, never future ones.
  const defaultMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1)

  function handleOpenChange(next: boolean) {
    if (next) {
      setStaged(value)
    }
    setOpen(next)
  }

  function handlePresetClick(key: PresetKey) {
    // 'custom' has no computed range of its own - it's a derived highlight state (whatever the
    // calendar currently holds that doesn't match another preset), never a value to stage.
    if (key === 'custom') {
      return
    }
    setStaged(computeRange(key, today))
  }

  function handleApply() {
    onChange?.(staged ?? { from: undefined })
    setOpen(false)
  }

  function handleCancel() {
    setStaged(value)
    setOpen(false)
  }

  const activePresetKey = matchPreset(staged, today)
  const triggerPresetKey = matchPreset(value, today)
  const triggerRangeText = formatTriggerRangeText(value)

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          aria-label={t.ariaLabel}
          className={cn(
            inputVariants(),
            'cursor-pointer items-center justify-start gap-2 [&_svg]:size-4 [&_svg]:shrink-0',
            className,
          )}
        >
          <CalendarIcon />
          {triggerPresetKey !== 'allTime' && triggerPresetKey !== 'custom' && (
            <Badge variant="outline" className="shrink-0 text-xs font-semibold">
              {t.presets[triggerPresetKey]}
            </Badge>
          )}
          <span className="min-w-0 truncate">{triggerRangeText ?? t.allTime}</span>
          <ChevronDown className="ms-auto shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end">
        <div className="flex">
          <div className="flex w-44 flex-none flex-col border-e border-border py-2">
            <button
              type="button"
              onClick={() => handlePresetClick('allTime')}
              className={cn(
                PRESET_BUTTON_CLASS,
                activePresetKey === 'allTime' && 'bg-accent font-semibold text-accent-foreground',
              )}
            >
              {t.allTime}
            </button>
            <Divider className="my-2" />
            {PRESET_ORDER.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => handlePresetClick(key)}
                className={cn(
                  PRESET_BUTTON_CLASS,
                  activePresetKey === key && 'bg-accent font-semibold text-accent-foreground',
                )}
              >
                {t.presets[key]}
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-center gap-2">
              <div className="flex flex-col gap-1">
                <Typography variant="label">{t.startDate}</Typography>
                <div className="rounded-md border border-border px-3 py-2 text-sm">
                  {staged?.from ? formatRangeDate(staged.from) : '—'}
                </div>
              </div>
              <span className="mt-5 text-muted-foreground">–</span>
              <div className="flex flex-col gap-1">
                <Typography variant="label">{t.endDate}</Typography>
                <div className="rounded-md border border-border px-3 py-2 text-sm">
                  {staged?.to ? formatRangeDate(staged.to) : '—'}
                </div>
              </div>
            </div>
            <Calendar
              mode="range"
              selected={staged}
              onSelect={setStaged}
              numberOfMonths={2}
              defaultMonth={defaultMonth}
              weekStartsOn={0}
              classNames={{ months: 'flex flex-col gap-3 max-h-96 overflow-y-auto' }}
            />
            <div className="flex justify-end gap-2 border-t border-border pt-3">
              <Button variant="ghost" onClick={handleCancel}>
                {t.cancel}
              </Button>
              <Button variant="primary" onClick={handleApply}>
                {t.apply}
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}
