import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Search } from 'lucide-react'
import { cn } from '@/shared/lib'
import { Button } from './Button'
import { Checkbox } from './Checkbox'
import { Input } from './Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'
import { Typography } from './Typography'

/** One thing the bar can search by. */
export interface SearchByKind {
  /** The kind's id, handed back by `onKindChange` / `onSearch`. */
  value: string
  /** Its name - in the list, on the trigger, and the value field's accessible name. */
  label: string
  /** A muted line after the name in the list ("e.g. 104700007"); never on the trigger. */
  hint?: string
  /** Shown before the name, on the trigger and in the list (an application's own icon set). */
  icon?: ReactNode
  /** The value field's placeholder while this kind is picked. */
  placeholder?: string
}

export interface SearchByBarProps {
  /** What the bar can search by, in the list's order. */
  kinds: readonly SearchByKind[]
  /** The picked kind's `value`. */
  kind: string
  /** A kind was picked. The typed value is kept; reset the old kind's `fields` here. */
  onKindChange: (kind: string) => void
  /** Search was pressed (or Enter) with a non-empty value - the value is trimmed. */
  onSearch: (kind: string, value: string) => void
  /**
   * The picked kind's own fields, between "Search by" and the value (a plate's code selects, say).
   * Each sits joined to its neighbours; give it a width from `sm` (`sm:w-32`) - below `sm` the bar
   * stacks and every part is full width.
   */
  fields?: ReactNode
  /** Fields after the value, before Search - e.g. a `SearchByBarToggle`. Joined like `fields`. */
  trailing?: ReactNode
  /** The icon in the value field and on Search - lucide's search glass when left out. */
  searchIcon?: ReactNode
  /** Overrides the default (translated) names: the list's, the form's and the button's. */
  labels?: Partial<{ searchBy: string; search: string; submit: string }>
  className?: string
}

/** The bar's parts after the first sit joined - one outline between two - from `sm`. */
const JOINED = 'sm:[&>*+*]:-ms-px'

/** The kind's icon and name, as the trigger and each list row start. */
function KindName({ kind }: Readonly<{ kind: SearchByKind }>) {
  return (
    <span className="flex items-center gap-2">
      {kind.icon && <span className="flex shrink-0 [&>svg]:size-5">{kind.icon}</span>}
      <span className="font-semibold">{kind.label}</span>
    </span>
  )
}

/**
 * A search-by-type bar: "Search by" (a `Select` of `kinds`, each with an optional icon and a muted
 * hint), the picked kind's own `fields`, the value, any `trailing` fields and Search - joined in
 * one row, stacked full width on a phone. The value is kept when the kind changes; Enter searches
 * too, and an empty value can't be searched. The kind is controlled, so the page decides which
 * fields a kind adds and what the search means (an Object profile's Person ID / Plate / Phone
 * number, say). It fills its row; give it `sm:self-start` to be only as wide as its parts.
 */
export function SearchByBar({
  kinds,
  kind,
  onKindChange,
  onSearch,
  fields,
  trailing,
  searchIcon,
  labels,
  className,
}: Readonly<SearchByBarProps>) {
  const { t } = useTranslation()
  const [value, setValue] = useState('')
  const trimmed = value.trim()
  const picked = kinds.find((option) => option.value === kind) ?? kinds[0]
  const glass = searchIcon ?? <Search />

  return (
    <form
      role="search"
      aria-label={labels?.search ?? t('common.searchByBar.search', 'Search')}
      className={cn('flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3', className)}
      onSubmit={(event) => {
        event.preventDefault()
        if (trimmed && picked) onSearch(picked.value, trimmed)
      }}
    >
      <div className={cn('flex min-w-0 flex-1 flex-col gap-2 sm:flex-row sm:gap-0', JOINED)}>
        <Select value={picked?.value} onValueChange={onKindChange}>
          <SelectTrigger
            aria-label={labels?.searchBy ?? t('common.searchByBar.searchBy', 'Search by')}
            className="w-full bg-popover sm:w-56"
          >
            {/* the trigger shows the name only, never the option's hint */}
            <SelectValue>{picked && <KindName kind={picked} />}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {kinds.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                <span className="flex items-center gap-2">
                  <KindName kind={option} />
                  {option.hint && (
                    <Typography variant="hint" as="span" className="text-muted-foreground">
                      {option.hint}
                    </Typography>
                  )}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {fields}
        {/* never narrower than a value needs, when the bar is only as wide as its parts */}
        <div className="relative min-w-0 flex-1 sm:min-w-72">
          <span className="pointer-events-none absolute start-3 top-1/2 flex -translate-y-1/2 text-foreground-secondary [&>svg]:size-5">
            {glass}
          </span>
          <Input
            type="search"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            aria-label={picked?.label}
            placeholder={picked?.placeholder ?? t('common.searchByBar.value', 'Enter a value')}
            className="ps-10"
          />
        </div>
        {trailing}
      </div>
      <Button type="submit" disabled={!trimmed} className="sm:min-w-28 [&>svg]:size-5">
        {glass}
        {labels?.submit ?? t('common.searchByBar.submit', 'Search')}
      </Button>
    </form>
  )
}

/** A checkbox cell for `SearchByBar`'s `trailing` (a phone number's MOI): outlined like a field. */
export function SearchByBarToggle({
  label,
  checked,
  onCheckedChange,
}: Readonly<{ label: string; checked: boolean; onCheckedChange: (checked: boolean) => void }>) {
  const id = useId()
  return (
    <span className="flex h-10 shrink-0 items-center gap-2 border border-input bg-card px-3">
      <Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <Typography variant="label" as="span" className="font-semibold">
        <label htmlFor={id}>{label}</label>
      </Typography>
    </span>
  )
}
