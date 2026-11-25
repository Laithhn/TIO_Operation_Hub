import * as React from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { Check, ChevronDown, Minus, Search, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'
import { TRIGGER_INTERACTION_CLASS } from './fieldStyles'
import { Popover, PopoverContent, PopoverTrigger } from './Popover'
import { Typography } from './Typography'

export interface TreeSelectNode {
  id: string
  label: string
  /** Omit/empty for a standalone, directly-selectable node (no cascading group behavior). */
  children?: TreeSelectNode[]
}

export interface TreeSelectLabels {
  placeholder: string
  searchPlaceholder: string
  noResults: string
  selectedCount: (count: number) => string
  clear: string
}

function useDefaultLabels(): TreeSelectLabels {
  const { t } = useTranslation()
  return {
    placeholder: t('common.treeSelect.placeholder', 'Select items...'),
    searchPlaceholder: t('common.treeSelect.searchPlaceholder', 'Search...'),
    noResults: t('common.treeSelect.noResults', 'No results.'),
    selectedCount: (count) => t('common.treeSelect.selectedCount', '{{count}} selected', { count }),
    clear: t('common.treeSelect.clear', 'Clear'),
  }
}

type FlatRow =
  | { kind: 'group'; id: string; label: string; childIds: string[] }
  | { kind: 'leaf'; id: string; label: string; indent: boolean }

type CheckState = 'checked' | 'indeterminate' | 'unchecked'

export interface TreeSelectProps {
  nodes: TreeSelectNode[]
  /** Selected leaf ids (and any standalone childless node ids) - never includes group ids themselves. */
  value: string[]
  onChange: (value: string[]) => void
  labels?: Partial<TreeSelectLabels>
  disabled?: boolean
  className?: string
  /** Fixed row height in px the virtualizer measures against - keep rows a uniform height for best perf. */
  rowHeight?: number
  /** Max px height of the scrollable option list before it scrolls internally. */
  maxListHeight?: number
}

function labelMatches(label: string, query: string) {
  return label.toLowerCase().includes(query)
}

/**
 * Searchable, virtualized (TanStack Virtual - only ever mounts the rows currently in view, so it
 * stays cheap at tens of thousands of items) multi-select dropdown. Supports a flat list of leaf
 * nodes or a two-level main-component/sub-component hierarchy: selecting a main component toggles
 * all of its sub-components together, and search matches against both levels.
 */
export function TreeSelect({
  nodes,
  value,
  onChange,
  labels,
  disabled,
  className,
  rowHeight = 36,
  maxListHeight = 320,
}: Readonly<TreeSelectProps>) {
  const t = { ...useDefaultLabels(), ...labels }
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState('')
  const selected = React.useMemo(() => new Set(value), [value])

  const rows = React.useMemo<FlatRow[]>(() => {
    const query = search.trim().toLowerCase()
    const result: FlatRow[] = []
    for (const node of nodes) {
      const children = node.children ?? []
      if (children.length === 0) {
        if (!query || labelMatches(node.label, query)) {
          result.push({ kind: 'leaf', id: node.id, label: node.label, indent: false })
        }
        continue
      }
      const groupMatches = !query || labelMatches(node.label, query)
      const matchingChildren = groupMatches
        ? children
        : children.filter((c) => labelMatches(c.label, query))
      if (!groupMatches && matchingChildren.length === 0) continue
      result.push({
        kind: 'group',
        id: node.id,
        label: node.label,
        childIds: children.map((c) => c.id),
      })
      for (const child of matchingChildren) {
        result.push({ kind: 'leaf', id: child.id, label: child.label, indent: true })
      }
    }
    return result
  }, [nodes, search])

  const toggleLeaf = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    onChange(Array.from(next))
  }

  const toggleGroup = (childIds: string[]) => {
    const next = new Set(selected)
    const allSelected = childIds.every((id) => next.has(id))
    for (const id of childIds) {
      if (allSelected) next.delete(id)
      else next.add(id)
    }
    onChange(Array.from(next))
  }

  const groupState = (childIds: string[]): CheckState => {
    const selectedCount = childIds.filter((id) => selected.has(id)).length
    if (selectedCount === 0) return 'unchecked'
    if (selectedCount === childIds.length) return 'checked'
    return 'indeterminate'
  }

  const triggerLabel = value.length > 0 ? t.selectedCount(value.length) : t.placeholder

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
          disabled={disabled}
          className={cn(
            'flex h-10 w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50',
            TRIGGER_INTERACTION_CLASS,
            className,
          )}
        >
          <span className={cn('truncate', value.length === 0 && 'text-muted-foreground')}>
            {triggerLabel}
          </span>
          <ChevronDown className="size-4 shrink-0 opacity-50" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0">
        {/* Mounted only while the popover is open - see TreeSelectList's own comment for why this
            guard is load-bearing, not just an optimization. */}
        {open && (
          <TreeSelectList
            rows={rows}
            selected={selected}
            rowHeight={rowHeight}
            maxListHeight={maxListHeight}
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder={t.searchPlaceholder}
            noResultsLabel={t.noResults}
            toggleLeaf={toggleLeaf}
            toggleGroup={toggleGroup}
            groupState={groupState}
          />
        )}

        {value.length > 0 && (
          <div className="flex items-center justify-between border-t border-border px-3 py-2">
            <Typography variant="hint">{t.selectedCount(value.length)}</Typography>
            <button
              type="button"
              onClick={() => onChange([])}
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

interface TreeSelectListProps {
  rows: FlatRow[]
  selected: Set<string>
  rowHeight: number
  maxListHeight: number
  search: string
  onSearchChange: (value: string) => void
  searchPlaceholder: string
  noResultsLabel: string
  toggleLeaf: (id: string) => void
  toggleGroup: (childIds: string[]) => void
  groupState: (childIds: string[]) => CheckState
}

/**
 * Split out of TreeSelect and mounted ONLY while the popover is open (see the `{open && ...}`
 * guard at the call site) - the scroll container `useVirtualizer` measures against doesn't exist
 * in the DOM until Radix Popover mounts PopoverContent. Calling `useVirtualizer` at the TreeSelect
 * level itself (unconditionally, on first mount of the whole component - which happens as soon as
 * TreeSelect's parent renders, long before any popover interaction) used to mean
 * `getScrollElement()` returned null the very first time the virtualizer initialized. That
 * desynced its internal range calculation from reality: reopening later reattached a real scroll
 * element and self-corrected, but the FIRST open of a TreeSelect's lifetime could paint a real
 * scrollbar (`getTotalSize()` was already right) with zero rendered rows
 * (`getVirtualItems()` stuck empty) until something forced a recompute. Mounting this component
 * fresh on every open means `useVirtualizer`'s own first-ever measurement always has a real,
 * already-attached scroll element to measure - the same reason a manual close-then-reopen always
 * masked the bug before this split existed.
 */
function TreeSelectList({
  rows,
  selected,
  rowHeight,
  maxListHeight,
  search,
  onSearchChange,
  searchPlaceholder,
  noResultsLabel,
  toggleLeaf,
  toggleGroup,
  groupState,
}: Readonly<TreeSelectListProps>) {
  const scrollRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
  }, [search])

  // TanStack Virtual's useVirtualizer() returns functions the React Compiler can't prove are
  // memoization-safe, so it skips optimizing this component - a known library-shape limitation,
  // not something fixable from the call site.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 12,
  })

  return (
    <>
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <Search className="size-4 shrink-0 opacity-50" />
        <input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder={searchPlaceholder}
          className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div
        ref={scrollRef}
        role="listbox"
        aria-multiselectable="true"
        className="overflow-auto p-1"
        style={{ maxHeight: maxListHeight }}
      >
        {rows.length === 0 ? (
          <Typography variant="hint" className="block p-4 text-center">
            {noResultsLabel}
          </Typography>
        ) : (
          <div style={{ height: virtualizer.getTotalSize(), position: 'relative' }}>
            {virtualizer.getVirtualItems().map((virtualRow) => {
              const row = rows[virtualRow.index]
              const style: React.CSSProperties = {
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: virtualRow.size,
                transform: `translateY(${virtualRow.start}px)`,
              }

              if (row.kind === 'group') {
                return (
                  <TreeSelectRow
                    key={row.id}
                    style={style}
                    label={row.label}
                    state={groupState(row.childIds)}
                    bold
                    onToggle={() => toggleGroup(row.childIds)}
                  />
                )
              }

              return (
                <TreeSelectRow
                  key={row.id}
                  style={style}
                  label={row.label}
                  state={selected.has(row.id) ? 'checked' : 'unchecked'}
                  indent={row.indent}
                  onToggle={() => toggleLeaf(row.id)}
                />
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}

interface TreeSelectRowProps {
  label: string
  state: CheckState
  onToggle: () => void
  style: React.CSSProperties
  bold?: boolean
  indent?: boolean
}

function TreeSelectRow({
  label,
  state,
  onToggle,
  style,
  bold,
  indent,
}: Readonly<TreeSelectRowProps>) {
  return (
    <button
      type="button"
      role="option"
      aria-selected={state !== 'unchecked'}
      onClick={onToggle}
      style={style}
      className={cn(
        'flex w-full cursor-pointer items-center gap-2 rounded-sm px-2 text-start text-sm outline-none',
        'hover:bg-muted focus-visible:bg-muted',
        bold && 'font-semibold',
        indent && 'ps-6',
      )}
    >
      <span
        className={cn(
          // Same border treatment as shared/ui's Checkbox - this box is its visual twin, so the
          // two must not drift apart on visibility (a bare 1px `border-input` box reads as
          // practically invisible against a card/table row - see Checkbox.tsx's own comment).
          'flex size-4 shrink-0 items-center justify-center rounded-sm border-2 border-muted-foreground',
          state !== 'unchecked' && 'border-primary bg-primary text-primary-foreground',
        )}
      >
        {state === 'checked' && <Check className="size-3" />}
        {state === 'indeterminate' && <Minus className="size-3" />}
      </span>
      <span className="truncate">{label}</span>
    </button>
  )
}
