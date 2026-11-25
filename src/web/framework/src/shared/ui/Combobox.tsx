import * as React from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { cn } from '@/shared/lib'
import { TRIGGER_INTERACTION_CLASS } from './fieldStyles'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { Typography } from './Typography'

export interface ComboboxOption {
  value: string
  label: string
  disabled?: boolean
}

export interface ComboboxLabels {
  placeholder: string
  searchPlaceholder: string
  noResults: string
  clear: string
}

const defaultLabels: ComboboxLabels = {
  placeholder: 'Select an option...',
  searchPlaceholder: 'Search...',
  noResults: 'No results.',
  clear: 'Clear selection',
}

export interface ComboboxProps {
  options: ComboboxOption[]
  value?: string
  onChange: (value: string) => void
  labels?: Partial<ComboboxLabels>
  disabled?: boolean
  /** Shows a clear ("x") button in the trigger once a value is selected. */
  clearable?: boolean
  className?: string
  /** Max px height of the scrollable option list before it scrolls internally. */
  maxListHeight?: number
  /** Required whenever there's no associated visible <label> (e.g. a bare filter row) - a
   * combobox's accessible name must describe what it filters/selects, not just echo the
   * currently-selected option's text (which is all a sighted user sees), or a screen reader
   * user has no way to tell what the control is for. */
  'aria-label'?: string
  /** Set automatically by shared/ui/FormField when this Combobox is its child - rarely needs
   * passing explicitly. */
  'aria-labelledby'?: string
}

function labelMatches(label: string, query: string) {
  return label.toLowerCase().includes(query)
}

/**
 * Searchable single-select dropdown - the same Popover-driven shell as `TreeSelect`, without the
 * tree/multi-select machinery, for the common case of picking one value out of a flat, filterable
 * list (e.g. a long list of customers/sites/users a native `<select>` is too slow to scan).
 */
export function Combobox({
  options,
  value,
  onChange,
  labels,
  disabled,
  clearable,
  className,
  maxListHeight = 300,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
}: Readonly<ComboboxProps>) {
  const t = { ...defaultLabels, ...labels }
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')
  const listRef = React.useRef<HTMLDivElement>(null)
  const listId = React.useId()

  const filtered = React.useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return options
    return options.filter((option) => labelMatches(option.label, query))
  }, [options, search])

  React.useEffect(() => {
    listRef.current?.scrollTo({ top: 0 })
  }, [search])

  const selectedOption = options.find((option) => option.value === value)

  const handleSelect = (optionValue: string) => {
    onChange(optionValue)
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setSearch('')
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          disabled={disabled}
          className={cn(
            'flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50',
            TRIGGER_INTERACTION_CLASS,
            className,
          )}
        >
          <span className={cn('truncate', !selectedOption && 'text-muted-foreground')}>
            {selectedOption ? selectedOption.label : t.placeholder}
          </span>
          <ChevronDown className="size-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0">
        <div className="flex items-center gap-2 border-b border-border px-3 py-2">
          <Search className="size-4 shrink-0 opacity-50" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t.searchPlaceholder}
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div
          ref={listRef}
          id={listId}
          role="listbox"
          className="overflow-auto p-1"
          style={{ maxHeight: maxListHeight }}
        >
          {filtered.length === 0 ? (
            <Typography variant="hint" className="block p-4 text-center">
              {t.noResults}
            </Typography>
          ) : (
            filtered.map((option) => (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                disabled={option.disabled}
                onClick={() => handleSelect(option.value)}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-start text-sm outline-none',
                  'hover:bg-muted focus-visible:bg-muted',
                  'disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
                )}
              >
                <span className="flex size-4 shrink-0 items-center justify-center">
                  {option.value === value && <Check className="size-4" />}
                </span>
                <span className="truncate">{option.label}</span>
              </button>
            ))
          )}
        </div>

        {clearable && selectedOption && (
          <div className="flex items-center justify-end border-t border-border px-3 py-2">
            <button
              type="button"
              onClick={() => handleSelect('')}
              className="flex cursor-pointer items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" />
              {t.clear}
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
