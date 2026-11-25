import * as React from 'react'
import {
  type Column,
  type ColumnDef,
  type ColumnFiltersState,
  type OnChangeFn,
  type PaginationState,
  type RowData,
  type RowSelectionState,
  type SortingState,
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  flexRender,
  metaHelper,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Download,
} from 'lucide-react'
import { cn } from '@/shared/lib'
import { Button } from './Button'
import { Checkbox } from './Checkbox'
import { DatePicker } from './DatePicker'
import { Divider } from './Divider'
import { Input } from './Input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './Select'
import { Typography } from './Typography'

/** Per-column config colocated with the column def instead of a parallel array that could drift
 *  out of sync - v9's per-table `columnMeta` slot (below) replaces v8's global `declare module`
 *  augmentation, so this type stays scoped to DataTable instead of merging into every table. */
interface DataTableColumnMeta {
  filter?:
    | { type: 'text'; placeholder?: string }
    | { type: 'select'; options: { label: string; value: string }[]; placeholder?: string }
    | { type: 'date'; placeholder?: string }
  /** Opt-in per-column override: wraps long cell text (`whitespace-normal break-words`)
   *  instead of clipping it to one line with no way to read the rest. Off by default so every
   *  other table in the app keeps its existing truncating behavior. */
  wrapText?: boolean
  /** Opt-in per-column override: pins the column to exactly its declared `size` instead of
   *  letting it flex. Every other column shares the leftover width evenly (`1fr`), which is
   *  right for text columns but leaves a narrow utility column - a checkbox, a single icon
   *  button - stranded in a track as wide as a text one. Set `size` alongside this, or the
   *  column pins to TanStack's 150px default and nothing changes. */
  fixedWidth?: boolean
}

// Every feature/row-model slot DataTable actually uses, registered once at module scope (not
// per-render) per TanStack Table v9's explicit-features architecture. `manualPagination`/
// `manualSorting`/`manualFiltering` (still passed as table options below) are what actually skip
// a stage at runtime - registering a row-model slot here only makes the capability exist, it
// doesn't force it to run. `columnVisibilityFeature`/`columnSizingFeature` aren't optional here:
// v9 gates `getVisibleCells`/`getVisibleLeafColumns` (row rendering, CSV export) and `getSize`/
// `getTotalSize` (column width) behind them even though DataTable never exposes a toggle-columns
// or resize UI. `facetedUniqueValues` (registered in the old v8 code) is dropped - grepping the
// app found no caller ever reads `column.getFacetedUniqueValues()`.
const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  columnSizingFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: { includesString: filterFn_includesString, equalsString: filterFn_equalsString },
  columnMeta: metaHelper<DataTableColumnMeta>(),
})

type DataTableFeatures = typeof dataTableFeatures

/** The `ColumnDef` shape every DataTable caller builds its `columns` array from - bakes in
 *  DataTable's fixed feature set so callers never need to import `tableFeatures`/`ColumnDef`
 *  generics themselves. */
export type DataTableColumnDef<TData extends RowData, TValue = unknown> = ColumnDef<
  DataTableFeatures,
  TData,
  TValue
>
type DataTableColumn<TData extends RowData> = Column<DataTableFeatures, TData, unknown>

// Radix Select forbids an empty-string item value, so this sentinel represents "no filter"
// for select-type filter cells.
const CLEAR_FILTER_VALUE = '__vitip_clear_filter__'

export interface DataTableLabels {
  rowsPerPage: string
  pageInfo: (page: number, pageCount: number) => string
  showingInfo: (start: number, end: number, total: number) => string
  previousPage: string
  nextPage: string
  noResults: string
  filterPlaceholder: string
  clearFilter: string
  export: string
}

const defaultLabels: DataTableLabels = {
  rowsPerPage: 'Rows per page',
  pageInfo: (page, pageCount) => `Page ${page} of ${pageCount}`,
  showingInfo: (start, end, total) => `Showing ${start}-${end} of ${total}`,
  previousPage: 'Previous page',
  nextPage: 'Next page',
  noResults: 'No results.',
  filterPlaceholder: 'Filter…',
  clearFilter: 'All',
  export: 'Export',
}

export interface DataTableProps<TData extends RowData> {
  columns: DataTableColumnDef<TData>[]
  data: TData[]
  /**
   * Stable per-row id (e.g. a domain id, not the array index) - keeps React/virtualizer row
   * identity correct when `data` is replaced wholesale on every live update (polling, websocket).
   */
  getRowId?: (row: TData, index: number) => string
  isLoading?: boolean
  className?: string
  rowClassName?: string
  /** Fixed row height in px the virtualizer measures against - keep rows a uniform height for best perf. */
  rowHeight?: number
  /** Max px height of the scrollable body before it scrolls internally. */
  maxBodyHeight?: number
  pagination: PaginationState
  onPaginationChange: OnChangeFn<PaginationState>
  /** Total page count - required when `manualPagination` is true, ignored otherwise. */
  pageCount?: number
  /** false (default): `data` holds the full set, paged client-side. true: `data` already holds
   *  just the current page's rows (server-paginated) and `pageCount` must be supplied. */
  manualPagination?: boolean
  /** Total row count across all pages, for the "Showing X-Y of Z" label - required when
   *  `manualPagination` is true (since `data` only holds the current page's rows), ignored
   *  otherwise (inferred from `data.length`). */
  totalCount?: number
  pageSizeOptions?: number[]
  labels?: Partial<DataTableLabels>
  /** Sorting state. Omit for an uncontrolled table (sort state lives inside DataTable); pass both
   *  this and `onSortingChange` to control it (e.g. to persist it, or to drive a server request). */
  sorting?: SortingState
  onSortingChange?: OnChangeFn<SortingState>
  /** false (default): sorting applied to `data` client-side. true: `data` already arrives sorted
   *  by the server - DataTable only reports the requested sort via `onSortingChange`. */
  manualSorting?: boolean
  enableMultiSort?: boolean
  /** Renders a per-column filter row under the headers. Only columns whose `ColumnDef.meta.filter`
   *  is set get a filter input; others render an empty cell to keep columns aligned. */
  enableColumnFilters?: boolean
  columnFilters?: ColumnFiltersState
  onColumnFiltersChange?: OnChangeFn<ColumnFiltersState>
  /** false (default): filtering applied to `data` client-side. true: `data` already arrives
   *  pre-filtered by the server - DataTable only reports the requested filters via
   *  `onColumnFiltersChange`. */
  manualFiltering?: boolean
  /** Adds a leading checkbox column and lets the caller drive selection. Controlled only - pass
   *  both `rowSelection` and `onRowSelectionChange`.
   *
   *  Two behaviours worth knowing before using this:
   *  1. **Pass `getRowId`.** TanStack's default row id is the array index, so with
   *     `manualPagination` page 2's row 0 collides with page 1's row 0 and selection scrambles
   *     across pages.
   *  2. **The header checkbox selects the loaded rows only.** Selections made on other pages
   *     survive in `rowSelection`, but there is no "select every matching row" semantic. */
  enableRowSelection?: boolean
  rowSelection?: RowSelectionState
  onRowSelectionChange?: OnChangeFn<RowSelectionState>
  /** Renders an Export button above the table. */
  enableExport?: boolean
  /** Overrides the built-in client-side CSV export (e.g. to hit a server export endpoint that
   *  streams every matching row, not just the currently loaded page). Receives the current sort/
   *  filter state so the caller can forward it to that endpoint. */
  onExport?: (state: { sorting: SortingState; columnFilters: ColumnFiltersState }) => void
  /** Filename (without extension) for the built-in CSV export. Ignored when `onExport` is set. */
  exportFileName?: string
}

function csvEscape(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

// Column headers are usually a plain string; anything richer (JSX, a sort icon) falls back to the
// column id, since there's no reasonable way to render a React element as a CSV cell.
function columnHeaderText<TData extends RowData>(column: DataTableColumn<TData>): string {
  const header = column.columnDef.header
  return typeof header === 'string' ? header : column.id
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map(csvEscape).join(',')).join('\r\n')
  // Leading BOM so Excel opens the file as UTF-8 (otherwise Arabic/non-ASCII cells mis-render).
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${filename}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function ColumnFilterInput<TData extends RowData>({
  column,
  labels,
}: {
  column: DataTableColumn<TData>
  labels: DataTableLabels
}) {
  const filter = column.columnDef.meta?.filter
  const value = column.getFilterValue()

  if (!filter) return null

  if (filter.type === 'text') {
    return (
      <Input
        value={(value as string) ?? ''}
        onChange={(e) => column.setFilterValue(e.target.value || undefined)}
        placeholder={filter.placeholder ?? labels.filterPlaceholder}
        aria-label={filter.placeholder ?? labels.filterPlaceholder}
        className="h-8"
      />
    )
  }

  if (filter.type === 'select') {
    return (
      <Select
        value={(value as string) ?? CLEAR_FILTER_VALUE}
        onValueChange={(next) =>
          column.setFilterValue(next === CLEAR_FILTER_VALUE ? undefined : next)
        }
      >
        <SelectTrigger
          size="sm"
          className="h-8 w-full"
          aria-label={filter.placeholder ?? labels.filterPlaceholder}
        >
          <SelectValue placeholder={filter.placeholder ?? labels.filterPlaceholder} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={CLEAR_FILTER_VALUE}>{labels.clearFilter}</SelectItem>
          {filter.options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    )
  }

  return (
    <DatePicker
      value={value as Date | undefined}
      onChange={(date) => column.setFilterValue(date)}
      placeholder={filter.placeholder ?? labels.filterPlaceholder}
      className="h-8"
    />
  )
}

/**
 * The leading checkbox column for a selectable DataTable. Built here rather than hand-rolled per
 * page so the next table that needs selection gets the same markup and the same accessible names.
 * Prepend it to your own `columns` array (inside the same useMemo, so the reference stays stable).
 */
export function selectionColumn<TData extends RowData>(labels: {
  selectAll: string
  selectRow: string
}): DataTableColumnDef<TData> {
  return {
    id: 'select',
    // A checkbox needs 16px plus the cell's own px-4 padding, not an equal share of the table -
    // see the `fixedWidth` note on gridTemplateColumns below.
    size: 48,
    meta: { fixedWidth: true },
    header: ({ table }) => (
      <Checkbox
        aria-label={labels.selectAll}
        checked={table.getIsAllPageRowsSelected()}
        onCheckedChange={(checked) => table.toggleAllPageRowsSelected(checked)}
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        aria-label={labels.selectRow}
        checked={row.getIsSelected()}
        onCheckedChange={(checked) => row.toggleSelected(checked)}
      />
    ),
  }
}

/**
 * Headless, virtualized, paginated table (TanStack Table + TanStack Virtual) styled from this
 * app's theme tokens. Only visible rows are ever mounted, so it stays cheap to re-render on
 * frequent live-data updates (polling/websocket) as long as `columns` is a stable reference
 * (define it with useMemo/module scope in the caller) and `getRowId` returns a stable per-row id.
 */
export function DataTable<TData extends RowData>({
  columns,
  data,
  getRowId,
  isLoading,
  className,
  rowClassName,
  rowHeight = 44,
  maxBodyHeight = 480,
  pagination,
  onPaginationChange,
  pageCount,
  manualPagination = false,
  totalCount,
  pageSizeOptions = [10, 20, 50, 100],
  labels,
  sorting,
  onSortingChange,
  manualSorting = false,
  enableMultiSort = false,
  enableColumnFilters = false,
  columnFilters,
  onColumnFiltersChange,
  manualFiltering = false,
  enableRowSelection = false,
  rowSelection,
  onRowSelectionChange,
  enableExport = false,
  onExport,
  exportFileName = 'export',
}: DataTableProps<TData>) {
  const t = { ...defaultLabels, ...labels }
  const scrollRef = React.useRef<HTMLDivElement>(null)

  // Horizontal scroll shadows: on a narrow viewport this table's own `overflow-auto` (below)
  // already lets a user scroll to reach columns past the fold, but nothing signals that more
  // columns exist at all when there's no visible native scrollbar. Mirrors the browser's own
  // scroll/ResizeObserver-driven pattern for the same class of "is there more?" problem.
  const [scrollShadows, setScrollShadows] = React.useState({ left: false, right: false })
  const updateScrollShadows = React.useCallback(() => {
    const el = scrollRef.current
    if (!el) return
    const maxScroll = el.scrollWidth - el.clientWidth
    if (maxScroll <= 0) {
      setScrollShadows({ left: false, right: false })
      return
    }
    const isRtl = getComputedStyle(el).direction === 'rtl'
    // scrollLeft runs negative in RTL (Chrome/Firefox). Normalize to "distance scrolled from the
    // reading-start edge" so the two offsets below are always >= 0 regardless of direction.
    const startOffset = isRtl ? -el.scrollLeft : el.scrollLeft
    const endOffset = maxScroll - startOffset
    const EPSILON_PX = 1
    // Which physical edge (left/right) corresponds to "start hidden" vs. "end hidden" flips with
    // direction.
    setScrollShadows(
      isRtl
        ? { left: endOffset > EPSILON_PX, right: startOffset > EPSILON_PX }
        : { left: startOffset > EPSILON_PX, right: endOffset > EPSILON_PX },
    )
  }, [])

  React.useEffect(() => {
    const el = scrollRef.current
    if (!el) return undefined
    updateScrollShadows()
    const resizeObserver = new ResizeObserver(updateScrollShadows)
    resizeObserver.observe(el)
    el.addEventListener('scroll', updateScrollShadows, { passive: true })
    return () => {
      resizeObserver.disconnect()
      el.removeEventListener('scroll', updateScrollShadows)
    }
    // Re-measures whenever the column set or row data changes shape, not just on resize/scroll -
    // e.g. toggling enableColumnFilters or a columns prop change can change scrollWidth outright.
  }, [updateScrollShadows, columns, data])

  // Uncontrolled fallback: a caller that only needs client-side sort/filter (the common case)
  // doesn't have to lift this state itself - only pass `sorting`/`columnFilters` +
  // their `onChange` when the state needs to be observed or driven externally (server mode).
  const [internalSorting, setInternalSorting] = React.useState<SortingState>([])
  const isSortingControlled = sorting !== undefined
  const sortingState = isSortingControlled ? sorting : internalSorting
  const handleSortingChange: OnChangeFn<SortingState> = (updater) => {
    if (isSortingControlled) onSortingChange?.(updater)
    else setInternalSorting(updater)
  }

  const [internalColumnFilters, setInternalColumnFilters] = React.useState<ColumnFiltersState>([])
  const isFiltersControlled = columnFilters !== undefined
  const columnFiltersState = isFiltersControlled ? columnFilters : internalColumnFilters
  const handleColumnFiltersChange: OnChangeFn<ColumnFiltersState> = (updater) => {
    if (isFiltersControlled) onColumnFiltersChange?.(updater)
    else setInternalColumnFilters(updater)
    // A changed filter can shrink the result set out from under the current page - always land
    // back on page 1 rather than showing a stale/empty page (same reasoning as the page-size
    // change below).
    onPaginationChange({ pageIndex: 0, pageSize: pagination.pageSize })
  }

  // Each column's default filter matcher is picked from its declared filter type, so callers
  // don't have to remember to set `filterFn` themselves (substring match for free text, exact
  // match for a fixed set of select options).
  const resolvedColumns = React.useMemo(
    () =>
      columns.map((column) => {
        const filterType = column.meta?.filter?.type
        if (!filterType || column.filterFn) return column
        // `pnpm typecheck` (tsc -b, the authoritative check) needs the `as DataTableColumnDef<TData>`
        // below - without it, `filterFn`'s ternary widens to `string` instead of TanStack
        // Table's narrower FilterFnOption<TFeatures, TData>, a real type error. ESLint's own
        // type-aware pass (via projectService) resolves this differently and considers the same
        // assertion unnecessary - a divergence between the two programs, not a case to drop it.
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
        return {
          ...column,
          filterFn: filterType === 'text' ? 'includesString' : 'equalsString',
        } as DataTableColumnDef<TData>
      }),
    [columns],
  )

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns: resolvedColumns,
    state: {
      pagination,
      sorting: sortingState,
      columnFilters: columnFiltersState,
      rowSelection: rowSelection ?? {},
    },
    onPaginationChange,
    onSortingChange: handleSortingChange,
    onColumnFiltersChange: handleColumnFiltersChange,
    enableRowSelection,
    onRowSelectionChange,
    pageCount: manualPagination ? (pageCount ?? -1) : undefined,
    manualPagination,
    manualSorting,
    manualFiltering,
    enableMultiSort,
    // TanStack Table defaults this to true, which resets pageIndex to 0 whenever the `data`
    // reference changes - exactly what happens on every tick of a live-updating dataset, so a
    // user would get silently bounced back to page 1 mid-navigation. Pagination should only move
    // when the user (or the caller) asks it to.
    autoResetPageIndex: false,
    getRowId,
  })

  const rows = table.getRowModel().rows

  // TanStack Virtual's useVirtualizer() returns functions the React Compiler can't prove are
  // memoization-safe, so it skips optimizing this component - a known library-shape limitation,
  // not something fixable from the call site. (v9's useTable() no longer trips this rule itself -
  // v8's useReactTable() did, and its own now-removed disable comment was masking this one too,
  // since the compiler stops looking for further incompatible-library calls in a function once it
  // finds one.)
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  })

  const virtualRows = virtualizer.getVirtualItems()
  // A per-column px floor (`minmax(px, 1fr)`), not `minmax(0, fr)` - the latter makes the grid's
  // total width always exactly equal the container width, so a narrow viewport just shrinks every
  // column below its own text instead of overflowing. With a real floor, columns still share any
  // extra width evenly on a wide screen (the `1fr` half) but the track gets real intrinsic width
  // once the floors sum past the container, so the wrapper's existing `overflow-auto` can actually
  // produce a horizontal scrollbar instead of clipping cell text.
  //
  // A `meta.fixedWidth` column opts out of that `1fr` share entirely and pins to its own `size`.
  // Without it every track resolves to the same width (`1fr` splits the leftover evenly and no
  // floor is tall enough to freeze a track out of that split), so a 16px checkbox column ended up
  // as wide as a text one - a ~150px gutter between the checkbox and the first real column.
  const gridTemplateColumns = table
    .getFlatHeaders()
    .map((header) =>
      header.column.columnDef.meta?.fixedWidth
        ? `${header.getSize()}px`
        : `minmax(${header.getSize()}px, 1fr)`,
    )
    .join(' ')
  const tableMinWidth = table.getTotalSize()

  const { pageIndex, pageSize } = pagination
  const resolvedPageCount = Math.max(manualPagination ? (pageCount ?? 1) : table.getPageCount(), 1)
  // In client mode this must be the *filtered* count, not data.length - otherwise "Showing X-Y of
  // Z" keeps reporting the pre-filter total once a column filter narrows the result set.
  const resolvedTotalCount = manualPagination
    ? (totalCount ?? 0)
    : table.getFilteredRowModel().rows.length
  const rowStart = resolvedTotalCount === 0 ? 0 : pageIndex * pageSize + 1
  const rowEnd = Math.min((pageIndex + 1) * pageSize, resolvedTotalCount)

  const handleExport = () => {
    if (onExport) {
      onExport({ sorting: sortingState, columnFilters: columnFiltersState })
      return
    }
    const visibleColumns = table.getVisibleLeafColumns()
    downloadCsv(exportFileName, [
      visibleColumns.map((column) => columnHeaderText(column)),
      ...rows.map((row) => visibleColumns.map((column) => String(row.getValue(column.id) ?? ''))),
    ])
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {enableExport && (
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="size-4" />
            {t.export}
          </Button>
        </div>
      )}

      <div className="relative">
        <div
          ref={scrollRef}
          role="table"
          aria-rowcount={rows.length}
          className="overflow-auto rounded-lg border border-border"
          style={{ maxHeight: maxBodyHeight }}
        >
          {/* Gives the header/body rowgroups real intrinsic width (the sum of each column's px
            floor) instead of just the scroller's viewport width - without this, only the header
            row (which sizes itself from `gridTemplateColumns` directly) would grow, while the body
            rowgroup's absolutely-positioned rows (each `width: 100%`, below) would still resolve
            against the narrower scroller width and stop short of the scrolled-in columns. */}
          <div style={{ minWidth: tableMinWidth }}>
            <div role="rowgroup" className="sticky top-0 z-10 bg-muted">
              {table.getHeaderGroups().map((headerGroup) => (
                <div
                  role="row"
                  key={headerGroup.id}
                  className="grid"
                  style={{ gridTemplateColumns }}
                >
                  {headerGroup.headers.map((header) => {
                    const canSort = header.column.getCanSort()
                    const sortDirection = header.column.getIsSorted()
                    return (
                      <div
                        role="columnheader"
                        key={header.id}
                        aria-sort={
                          sortDirection === 'asc'
                            ? 'ascending'
                            : sortDirection === 'desc'
                              ? 'descending'
                              : canSort
                                ? 'none'
                                : undefined
                        }
                        className="truncate px-4 py-3 text-start text-xs font-semibold uppercase tracking-wide text-muted-foreground"
                      >
                        {header.isPlaceholder ? null : canSort ? (
                          <button
                            type="button"
                            // `uppercase` is re-declared here, not just inherited from the cell
                            // above: the UA stylesheet sets `button { text-transform: none }`, which
                            // Tailwind's preflight doesn't reset, so a sortable header rendered
                            // mixed-case next to its uppercase non-sortable neighbours.
                            className="flex items-center gap-1 uppercase hover:text-foreground"
                            onClick={header.column.getToggleSortingHandler()}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                            {sortDirection === 'asc' ? (
                              <ArrowUp aria-hidden className="size-3.5" />
                            ) : sortDirection === 'desc' ? (
                              <ArrowDown aria-hidden className="size-3.5" />
                            ) : (
                              <ChevronsUpDown aria-hidden className="size-3.5 opacity-50" />
                            )}
                          </button>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </div>
                    )
                  })}
                </div>
              ))}

              {enableColumnFilters && (
                <div
                  role="row"
                  className="grid border-t border-border"
                  style={{ gridTemplateColumns }}
                >
                  {table.getFlatHeaders().map((header) => (
                    <div role="cell" key={header.id} className="px-2 py-2">
                      <ColumnFilterInput column={header.column} labels={t} />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              role="rowgroup"
              style={{ height: virtualizer.getTotalSize(), position: 'relative' }}
            >
              {rows.length === 0 && !isLoading && (
                // Wrapped in role="row" > role="cell" (not a bare Typography) - a rowgroup's only
                // valid children are rows (WCAG 1.3.1 / axe's aria-required-children), and this div
                // is already role="rowgroup" above.
                <div role="row">
                  <div role="cell">
                    <Typography variant="hint" className="p-6 text-center">
                      {t.noResults}
                    </Typography>
                  </div>
                </div>
              )}
              {virtualRows.map((virtualRow) => {
                const row = rows[virtualRow.index]
                return (
                  <div
                    role="row"
                    key={row.id}
                    ref={virtualizer.measureElement}
                    data-index={virtualRow.index}
                    className={cn(
                      'grid items-center border-b border-border last:border-b-0 hover:bg-muted/50',
                      rowClassName,
                    )}
                    style={{
                      gridTemplateColumns,
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      // minHeight (not height) - a fixed height would clip/overlap wrapped content
                      // (see the `wrapText` column meta above) since it would stop the row's real
                      // rendered box from ever growing past the estimate, defeating the
                      // measureElement-driven remeasurement below (it measures this same box).
                      minHeight: virtualRow.size,
                      transform: `translateY(${virtualRow.start}px)`,
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <div
                        role="cell"
                        key={cell.id}
                        className={cn(
                          'px-4 py-3 text-sm',
                          cell.column.columnDef.meta?.wrapText
                            ? 'whitespace-normal break-words'
                            : 'truncate',
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </div>
                    ))}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        {/* Edge-fade cues for hidden columns past the horizontal fold - siblings of the scroll
            container above (which owns `scrollRef`/`overflow-auto`), not descendants of it: an
            absolutely-positioned descendant of a scroll container is part of its scrollable
            overflow and would translate with the content instead of staying pinned to the true
            viewport edge. This `relative` wrapper is the positioning root instead. Purely
            decorative (aria-hidden) - the scrollbar/swipe/keyboard affordance this points at
            already exists via the scroll container's own overflow-auto; this only makes "there's
            more" visible when nothing else does (no native scrollbar rendered, or a touch overlay
            scrollbar that's invisible at rest). Positioned with PHYSICAL left-0/right-0, not
            logical start/end - scrollShadows.left/right are already physical (computed against
            getComputedStyle direction above), and the gradient itself should stay visually pinned
            to the true left/right edge regardless of writing direction. */}
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-foreground/20 to-transparent transition-opacity duration-150',
            scrollShadows.left ? 'opacity-100' : 'opacity-0',
          )}
        />
        <div
          aria-hidden
          className={cn(
            'pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-foreground/20 to-transparent transition-opacity duration-150',
            scrollShadows.right ? 'opacity-100' : 'opacity-0',
          )}
        />
      </div>

      {/* The pager: what is on screen and how much of it - the count beside Rows per page - on the
          start side, the page and its arrows on the end side, over a hairline, so the row reads as
          one strip under the table instead of four loose pieces. */}
      <Divider />
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Typography variant="hint">
            {t.showingInfo(rowStart, rowEnd, resolvedTotalCount)}
          </Typography>
          <div className="flex items-center gap-2">
            <Typography variant="hint">{t.rowsPerPage}</Typography>
            <Select
              value={String(pageSize)}
              onValueChange={(value) =>
                onPaginationChange({ pageIndex: 0, pageSize: Number(value) })
              }
            >
              <SelectTrigger size="sm" className="w-20" aria-label={t.rowsPerPage}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Typography variant="hint">{t.pageInfo(pageIndex + 1, resolvedPageCount)}</Typography>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              aria-label={t.previousPage}
              disabled={pageIndex === 0}
              onClick={() => onPaginationChange({ pageIndex: pageIndex - 1, pageSize })}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label={t.nextPage}
              disabled={pageIndex >= resolvedPageCount - 1}
              onClick={() => onPaginationChange({ pageIndex: pageIndex + 1, pageSize })}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
