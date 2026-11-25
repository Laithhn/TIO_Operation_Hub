import type { DateRange } from 'react-day-picker'
import { toDateOnly } from '@/shared/lib'

/**
 * `allTime`/`custom` are not Google-Analytics-style concepts - `allTime` is a caller's own "no
 * filter" default, `custom` is a derived state (whatever the calendar currently holds that
 * doesn't match any computed preset), never a clickable action that changes the range.
 */
export type PresetKey =
  | 'allTime'
  | 'today'
  | 'yesterday'
  | 'thisWeek'
  | 'last7'
  | 'lastWeek'
  | 'last28'
  | 'last30'
  | 'thisMonth'
  | 'lastMonth'
  | 'last90'
  | 'quarterToDate'
  | 'thisYear'
  | 'custom'

/** Render order for the popover's preset list, `custom` first per the reference design. `allTime`
 * is deliberately excluded - it's rendered as its own row above a divider, not part of this list. */
export const PRESET_ORDER: PresetKey[] = [
  'custom',
  'today',
  'yesterday',
  'thisWeek',
  'last7',
  'lastWeek',
  'last28',
  'last30',
  'thisMonth',
  'lastMonth',
  'last90',
  'quarterToDate',
  'thisYear',
]

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function addDays(date: Date, days: number): Date {
  const next = startOfDay(date)
  next.setDate(next.getDate() + days)
  return next
}

/** Sunday-start week, matching the reference design's `S M T W T F S` header. */
function startOfWeek(date: Date): Date {
  return addDays(date, -date.getDay())
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

function startOfQuarter(date: Date): Date {
  return new Date(date.getFullYear(), Math.floor(date.getMonth() / 3) * 3, 1)
}

function startOfYear(date: Date): Date {
  return new Date(date.getFullYear(), 0, 1)
}

/**
 * Computes the concrete `{from, to}` for a preset relative to `today` - a parameter (not read
 * internally) so preset math is deterministically unit-testable. `allTime`/`custom` return
 * `undefined` (no computed range - `allTime` clears the filter, `custom` is never computed, only
 * matched). "This month"/"Quarter to date"/"This year" all end at `today`, not the period's own
 * end, since future dates can't have real activity; "Last month"/"Last week" are fully-elapsed
 * periods, ending at their own last day.
 */
export function computeRange(key: PresetKey, today: Date): DateRange | undefined {
  const day = startOfDay(today)

  switch (key) {
    case 'today':
      return { from: day, to: day }
    case 'yesterday': {
      const yesterday = addDays(day, -1)
      return { from: yesterday, to: yesterday }
    }
    case 'thisWeek':
      return { from: startOfWeek(day), to: day }
    case 'last7':
      return { from: addDays(day, -6), to: day }
    case 'lastWeek': {
      const lastWeekStart = addDays(startOfWeek(day), -7)
      return { from: lastWeekStart, to: addDays(lastWeekStart, 6) }
    }
    case 'last28':
      return { from: addDays(day, -27), to: day }
    case 'last30':
      return { from: addDays(day, -29), to: day }
    case 'thisMonth':
      return { from: startOfMonth(day), to: day }
    case 'lastMonth': {
      const lastMonthStart = new Date(day.getFullYear(), day.getMonth() - 1, 1)
      const lastMonthEnd = addDays(startOfMonth(day), -1)
      return { from: lastMonthStart, to: lastMonthEnd }
    }
    case 'last90':
      return { from: addDays(day, -89), to: day }
    case 'quarterToDate':
      return { from: startOfQuarter(day), to: day }
    case 'thisYear':
      return { from: startOfYear(day), to: day }
    case 'allTime':
    case 'custom':
    default:
      return undefined
  }
}

/**
 * Reverse lookup for the popover's active-preset highlight and the trigger's label: compares
 * `range` (via `toDateOnly`, so only the calendar day matters, not the `Date` object identity)
 * against every preset's own computed range. `undefined`/both-ends-empty matches `allTime`;
 * no preset match falls back to `custom`.
 */
export function matchPreset(range: DateRange | undefined, today: Date): PresetKey {
  if (!range?.from && !range?.to) {
    return 'allTime'
  }

  const from = range.from ? toDateOnly(range.from) : undefined
  const to = range.to ? toDateOnly(range.to) : undefined

  for (const key of PRESET_ORDER) {
    const computed = computeRange(key, today)
    if (!computed) {
      continue
    }
    const computedFrom = computed.from ? toDateOnly(computed.from) : undefined
    const computedTo = computed.to ? toDateOnly(computed.to) : undefined
    if (computedFrom === from && computedTo === to) {
      return key
    }
  }

  return 'custom'
}

/** Formats a date for the range chips/trigger label. Locale-dependent (matches the rest of this
 * app's date pickers, which likewise defer to `toLocaleDateString` rather than a fixed format). */
export function formatRangeDate(date: Date): string {
  return date.toLocaleDateString()
}
