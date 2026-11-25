import * as React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type {
  ColumnFiltersState,
  PaginationState,
  RowSelectionState,
  SortingState,
} from '@tanstack/react-table'
import { DataTable, type DataTableColumnDef, selectionColumn } from './Table'

// @tanstack/react-virtual measures its scroll container's real layout size to decide which rows
// are "in view" - jsdom has no layout engine, so the container always measures as 0x0 and no rows
// ever mount. Stubbing getBoundingClientRect doesn't help (the virtualizer's own memoized range
// calculation never re-runs off of it in this environment), so - as is standard practice for
// testing virtualized lists - the hook itself is replaced with a stub that renders every row.
vi.mock('@tanstack/react-virtual', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@tanstack/react-virtual')>()
  return {
    ...actual,
    useVirtualizer: ({
      count,
      estimateSize,
    }: {
      count: number
      estimateSize: (i: number) => number
    }) => ({
      getVirtualItems: () =>
        Array.from({ length: count }, (_, index) => ({
          index,
          key: index,
          start: index * estimateSize(index),
          size: estimateSize(index),
        })),
      getTotalSize: () =>
        Array.from({ length: count }, (_, index) => estimateSize(index)).reduce((a, b) => a + b, 0),
      measureElement: () => {},
    }),
  }
})

interface Row {
  id: string
  name: string
  status: 'online' | 'offline'
}

const rows: Row[] = [
  { id: '1', name: 'Charlie', status: 'online' },
  { id: '2', name: 'Alice', status: 'offline' },
  { id: '3', name: 'Bob', status: 'online' },
]

const columns: DataTableColumnDef<Row>[] = [
  {
    accessorKey: 'name',
    header: 'Name',
    meta: { filter: { type: 'text', placeholder: 'Filter by name' } },
  },
  {
    accessorKey: 'status',
    header: 'Status',
    meta: {
      filter: {
        type: 'select',
        placeholder: 'Filter by status',
        options: [
          { label: 'Online', value: 'online' },
          { label: 'Offline', value: 'offline' },
        ],
      },
    },
  },
]

function nameCells() {
  // The header + optional filter row live in their own (first) rowgroup - only the last
  // rowgroup holds actual data rows, regardless of whether the filter row is rendered.
  const rowgroups = screen.getAllByRole('rowgroup')
  const body = rowgroups[rowgroups.length - 1]
  return within(body)
    .getAllByRole('row')
    .map((row) => within(row).getAllByRole('cell')[0].textContent)
}

function TestTable(
  props: Partial<React.ComponentProps<typeof DataTable<Row>>> & { data?: Row[] } = {},
) {
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  return (
    <DataTable
      columns={columns}
      data={props.data ?? rows}
      getRowId={(row) => row.id}
      pagination={pagination}
      onPaginationChange={setPagination}
      {...props}
    />
  )
}

describe('DataTable sorting', () => {
  it('sorts rows ascending then descending on repeated header clicks, updating aria-sort', async () => {
    const user = userEvent.setup()
    render(<TestTable />)

    const nameHeader = screen.getByRole('columnheader', { name: /name/i })
    expect(nameHeader).toHaveAttribute('aria-sort', 'none')

    await user.click(within(nameHeader).getByRole('button'))
    expect(nameHeader).toHaveAttribute('aria-sort', 'ascending')
    expect(nameCells()).toEqual(['Alice', 'Bob', 'Charlie'])

    await user.click(within(nameHeader).getByRole('button'))
    expect(nameHeader).toHaveAttribute('aria-sort', 'descending')
    expect(nameCells()).toEqual(['Charlie', 'Bob', 'Alice'])
  })

  it('in manual mode, reports sort changes without reordering rows locally', async () => {
    const user = userEvent.setup()
    const onSortingChange = vi.fn()
    render(<TestTable manualSorting sorting={[]} onSortingChange={onSortingChange} />)

    const nameHeader = screen.getByRole('columnheader', { name: /name/i })
    await user.click(within(nameHeader).getByRole('button'))

    expect(onSortingChange).toHaveBeenCalled()
    // Server-driven mode: DataTable never reorders `data` itself.
    expect(nameCells()).toEqual(['Charlie', 'Alice', 'Bob'])
  })
})

describe('DataTable column filters', () => {
  it('narrows rows via the text filter cell', async () => {
    const user = userEvent.setup()
    render(<TestTable enableColumnFilters />)

    await user.type(screen.getByPlaceholderText('Filter by name'), 'ali')

    expect(nameCells()).toEqual(['Alice'])
  })

  it('narrows rows via the select filter cell', async () => {
    const user = userEvent.setup()
    render(<TestTable enableColumnFilters />)

    await user.click(screen.getByRole('combobox', { name: /filter by status/i }))
    await user.click(await screen.findByRole('option', { name: 'Online' }))

    expect(nameCells().sort()).toEqual(['Bob', 'Charlie'])
  })

  it('in manual mode, reports filter changes without filtering rows locally', async () => {
    const user = userEvent.setup()
    const onColumnFiltersChange = vi.fn()
    render(
      <TestTable
        enableColumnFilters
        manualFiltering
        columnFilters={[]}
        onColumnFiltersChange={onColumnFiltersChange}
      />,
    )

    await user.type(screen.getByPlaceholderText('Filter by name'), 'ali')

    expect(onColumnFiltersChange).toHaveBeenCalled()
    expect(nameCells()).toEqual(['Charlie', 'Alice', 'Bob'])
  })

  it('updates the "Showing X-Y of Z" total to the filtered count, not the full dataset', async () => {
    const user = userEvent.setup()
    render(<TestTable enableColumnFilters />)

    expect(screen.getByText('Showing 1-3 of 3')).toBeInTheDocument()

    await user.type(screen.getByPlaceholderText('Filter by name'), 'ali')

    expect(screen.getByText('Showing 1-1 of 1')).toBeInTheDocument()
  })
})

describe('DataTable export', () => {
  it('delegates to onExport with the current sort/filter state when provided', async () => {
    const user = userEvent.setup()
    const onExport = vi.fn()
    const sorting: SortingState = [{ id: 'name', desc: false }]
    const columnFilters: ColumnFiltersState = [{ id: 'status', value: 'online' }]
    render(
      <TestTable
        enableExport
        onExport={onExport}
        sorting={sorting}
        onSortingChange={() => {}}
        enableColumnFilters
        columnFilters={columnFilters}
        onColumnFiltersChange={() => {}}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Export' }))

    expect(onExport).toHaveBeenCalledWith({ sorting, columnFilters })
  })

  it('falls back to a built-in CSV download when onExport is not provided', async () => {
    const user = userEvent.setup()
    const createObjectURL = vi.fn(() => 'blob:mock')
    const revokeObjectURL = vi.fn()
    // jsdom doesn't implement createObjectURL/revokeObjectURL at all, so there's no existing
    // method for vi.spyOn to wrap - add them directly onto the real global URL (not
    // vi.stubGlobal, which would need vi.unstubAllGlobals() to undo and that also strips
    // setup.ts's one-time-stubbed ResizeObserver for the rest of this file).
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    render(<TestTable enableExport exportFileName="my-rows" />)
    await user.click(screen.getByRole('button', { name: 'Export' }))

    expect(createObjectURL).toHaveBeenCalled()
    expect(clickSpy).toHaveBeenCalled()

    clickSpy.mockRestore()
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  })
})

function SelectableTestTable(props: Partial<React.ComponentProps<typeof DataTable<Row>>> = {}) {
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const selectableColumns = React.useMemo(
    () => [selectionColumn<Row>({ selectAll: 'Select all', selectRow: 'Select row' }), ...columns],
    [],
  )
  return (
    <DataTable
      columns={selectableColumns}
      data={rows}
      getRowId={(row) => row.id}
      pagination={pagination}
      onPaginationChange={setPagination}
      enableRowSelection
      rowSelection={rowSelection}
      onRowSelectionChange={setRowSelection}
      {...props}
    />
  )
}

describe('DataTable row selection', () => {
  it('selects an individual row via its checkbox', async () => {
    const user = userEvent.setup()
    render(<SelectableTestTable />)

    const rowCheckboxes = screen.getAllByRole('checkbox', { name: 'Select row' })
    expect(rowCheckboxes[0]).not.toBeChecked()

    await user.click(rowCheckboxes[0])
    expect(rowCheckboxes[0]).toBeChecked()
  })

  it('selects every loaded row via the header checkbox', async () => {
    const user = userEvent.setup()
    render(<SelectableTestTable />)

    await user.click(screen.getByRole('checkbox', { name: 'Select all' }))

    for (const checkbox of screen.getAllByRole('checkbox', { name: 'Select row' })) {
      expect(checkbox).toBeChecked()
    }
  })
})

describe('DataTable pagination controls', () => {
  it('changes the page size via the rows-per-page select', async () => {
    const user = userEvent.setup()
    render(<TestTable />)

    await user.click(screen.getByRole('combobox', { name: 'Rows per page' }))
    await user.click(await screen.findByRole('option', { name: '20' }))

    expect(screen.getByText(/rows per page/i).parentElement).toHaveTextContent('20')
  })

  it('navigates to the next and previous page', async () => {
    const user = userEvent.setup()
    const manyRows = Array.from({ length: 5 }, (_, i) => ({
      id: String(i),
      name: `Row ${i}`,
      status: 'online' as const,
    }))
    // A controlled pagination wrapper with a small page size, so 5 rows span multiple pages -
    // the default pageSize=10 would fit them all on one page and leave nothing to page through.
    function PagedTable() {
      const [pagination, setPagination] = React.useState<PaginationState>({
        pageIndex: 0,
        pageSize: 2,
      })
      return (
        <DataTable
          columns={[columns[0]]}
          data={manyRows}
          getRowId={(row) => row.id}
          pagination={pagination}
          onPaginationChange={setPagination}
        />
      )
    }
    render(<PagedTable />)

    const prev = screen.getByRole('button', { name: 'Previous page' })
    const next = screen.getByRole('button', { name: 'Next page' })
    expect(prev).toBeDisabled()

    await user.click(next)
    expect(screen.getByText('Page 2 of 3')).toBeInTheDocument()

    await user.click(prev)
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()
  })
})

describe('DataTable date filter', () => {
  it('renders a DatePicker for a date-type column filter and reports the chosen date', async () => {
    const user = userEvent.setup()
    const dateColumns: DataTableColumnDef<Row>[] = [
      { ...columns[0], meta: { filter: { type: 'date' } } },
    ]
    render(<TestTable columns={dateColumns} enableColumnFilters />)

    const trigger = screen.getByRole('button', { name: /filter…/i })
    await user.click(trigger)
    const grid = await screen.findByRole('grid')
    const dayButton = within(grid)
      .getAllByRole('button')
      .find((button) => button.textContent === '15')
    expect(dayButton).toBeDefined()
    await user.click(dayButton!)

    // Selecting a day closes the calendar and the trigger now shows the picked date - confirming
    // the ColumnFilterInput 'date' branch's onChange actually reached column.setFilterValue.
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
    expect(trigger).not.toHaveTextContent('Filter…')
  })
})

describe('DataTable empty/loading states', () => {
  it('shows "No results." for an empty dataset, and nothing extra while loading', () => {
    const { rerender } = render(<TestTable data={[]} />)
    expect(screen.getByText('No results.')).toBeInTheDocument()
    expect(screen.getByText('Showing 0-0 of 0')).toBeInTheDocument()

    rerender(<TestTable data={[]} isLoading />)
    expect(screen.queryByText('No results.')).not.toBeInTheDocument()
  })
})

describe('DataTable manual pagination', () => {
  it('derives page count and total from pageCount/totalCount rather than the loaded page', () => {
    const [pagination] = [{ pageIndex: 0, pageSize: 10 }] as [PaginationState]
    render(
      <DataTable
        columns={columns}
        data={rows.slice(0, 1)}
        getRowId={(row) => row.id}
        pagination={pagination}
        onPaginationChange={() => {}}
        manualPagination
        pageCount={4}
        totalCount={31}
      />,
    )

    expect(screen.getByText('Page 1 of 4')).toBeInTheDocument()
    expect(screen.getByText('Showing 1-10 of 31')).toBeInTheDocument()
  })

  it('falls back to pageCount 1 / totalCount 0 when manual mode omits them', () => {
    render(
      <DataTable
        columns={columns}
        data={[]}
        getRowId={(row) => row.id}
        pagination={{ pageIndex: 0, pageSize: 10 }}
        onPaginationChange={() => {}}
        manualPagination
      />,
    )

    expect(screen.getByText('Page 1 of 1')).toBeInTheDocument()
    expect(screen.getByText('Showing 0-0 of 0')).toBeInTheDocument()
  })
})

describe('DataTable CSV export edge cases', () => {
  it('quotes a cell value containing a comma, and falls back to the column id for a JSX header', async () => {
    const user = userEvent.setup()
    let csvBlob: Blob | undefined
    const createObjectURL = vi.fn((blob: Blob) => {
      csvBlob = blob
      return 'blob:mock'
    })
    // See the "falls back to a built-in CSV download" test above for why this assigns onto the
    // real global URL rather than vi.stubGlobal/vi.unstubAllGlobals.
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    const jsxHeaderColumns: DataTableColumnDef<Row>[] = [
      { id: 'jsxCol', header: () => <span>Fancy</span>, accessorKey: 'name' },
    ]
    render(
      <TestTable
        columns={jsxHeaderColumns}
        data={[{ id: '1', name: 'A, "quoted"', status: 'online' }]}
        enableExport
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Export' }))

    expect(createObjectURL).toHaveBeenCalled()
    const text = await csvBlob!.text()
    expect(text).toContain('jsxCol')
    expect(text).toContain('"A, ""quoted"""')

    clickSpy.mockRestore()
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  })

  it('exports an empty string for a null/undefined cell value', async () => {
    const user = userEvent.setup()
    const createObjectURL = vi.fn(() => 'blob:mock')
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() })
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    const nullableColumns: DataTableColumnDef<Row>[] = [{ accessorKey: 'name', header: 'Name' }]
    render(
      <TestTable
        columns={nullableColumns}
        data={[{ id: '1', name: undefined as unknown as string, status: 'online' }]}
        enableExport
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Export' }))
    expect(createObjectURL).toHaveBeenCalled()

    clickSpy.mockRestore()
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  })
})

describe('DataTable filter placeholders', () => {
  it('falls back to the shared filterPlaceholder label when a filter sets none', () => {
    const noPlaceholderColumns: DataTableColumnDef<Row>[] = [
      { accessorKey: 'name', header: 'Name', meta: { filter: { type: 'text' } } },
      {
        accessorKey: 'status',
        header: 'Status',
        meta: { filter: { type: 'select', options: [{ label: 'Online', value: 'online' }] } },
      },
    ]
    render(<TestTable columns={noPlaceholderColumns} enableColumnFilters />)

    expect(screen.getByPlaceholderText('Filter…')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Filter…' })).toBeInTheDocument()
  })

  it('clears a text filter back to showing every row', async () => {
    const user = userEvent.setup()
    render(<TestTable enableColumnFilters />)

    const input = screen.getByPlaceholderText('Filter by name')
    await user.type(input, 'ali')
    expect(nameCells()).toEqual(['Alice'])

    await user.clear(input)
    expect(nameCells().sort()).toEqual(['Alice', 'Bob', 'Charlie'])
  })

  it('clears a select filter via the "All" item', async () => {
    const user = userEvent.setup()
    render(<TestTable enableColumnFilters />)

    await user.click(screen.getByRole('combobox', { name: /filter by status/i }))
    await user.click(await screen.findByRole('option', { name: 'Online' }))
    expect(nameCells().sort()).toEqual(['Bob', 'Charlie'])

    await user.click(screen.getByRole('combobox', { name: /filter by status/i }))
    await user.click(await screen.findByRole('option', { name: 'All' }))
    expect(nameCells().sort()).toEqual(['Alice', 'Bob', 'Charlie'])
  })
})

describe('DataTable column meta - wrapText and fixedWidth', () => {
  it('wraps long cell text instead of truncating when meta.wrapText is set', () => {
    const wrapColumns: DataTableColumnDef<Row>[] = [{ ...columns[0], meta: { wrapText: true } }]
    render(<TestTable columns={wrapColumns} />)

    const cell = screen.getAllByRole('cell')[0]
    expect(cell).toHaveClass('whitespace-normal', 'break-words')
    expect(cell).not.toHaveClass('truncate')
  })

  it('pins a fixedWidth column to its declared size instead of an even fr share', () => {
    render(
      <SelectableTestTable
      // Re-render with selection enabled but nothing else overridden - the selection column
      // itself carries { size: 48, meta: { fixedWidth: true } }.
      />,
    )

    const headerRow = screen.getAllByRole('row')[0]
    expect(headerRow.style.gridTemplateColumns).toContain('48px')
  })
})

describe('DataTable horizontal scroll shadows', () => {
  // jsdom's layout-free scrollWidth/clientWidth both read 0 by default (see the virtualizer mock
  // comment above), which always looks like "nothing to scroll" - override them on the prototype
  // so these tests can exercise the overflow branch. Restored after each test via
  // Reflect.deleteProperty, which falls back to jsdom's own (0-reading) implementation.
  function stubScrollMetrics(scrollWidth: number, clientWidth: number) {
    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get: () => scrollWidth,
    })
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => clientWidth,
    })
  }

  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth')
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  })

  it('shows no shadow when the table fits without overflowing', () => {
    stubScrollMetrics(800, 800)
    const { container } = render(<TestTable />)

    for (const shadow of container.querySelectorAll('.pointer-events-none')) {
      expect(shadow).toHaveClass('opacity-0')
    }
  })

  it('shows the end shadow at rest, and swaps to the start shadow once scrolled to the end', () => {
    stubScrollMetrics(2000, 800)
    const { container } = render(<TestTable />)
    const scroller = screen.getByRole('table')
    const [startShadow, endShadow] = container.querySelectorAll('.pointer-events-none')

    expect(startShadow).toHaveClass('opacity-0')
    expect(endShadow).toHaveClass('opacity-100')

    scroller.scrollLeft = 1200 // = scrollWidth - clientWidth, i.e. scrolled fully to the end
    fireEvent.scroll(scroller)

    expect(startShadow).toHaveClass('opacity-100')
    expect(endShadow).toHaveClass('opacity-0')
  })

  it('flips which physical edge each shadow tracks in RTL, since scrollLeft runs negative there', () => {
    stubScrollMetrics(2000, 800)
    const { container } = render(
      <div dir="rtl">
        <TestTable />
      </div>,
    )
    const scroller = screen.getByRole('table')
    // Physical DOM order (left div first, right div second) - not "start/end", which would
    // flip meaning under RTL and defeat the point of asserting the physical edges directly.
    const [leftShadow, rightShadow] = container.querySelectorAll('.pointer-events-none')

    // At rest (scrollLeft 0), RTL's reading-start edge is on the physical right - the mirror
    // image of the LTR case above, where scrollLeft 0 hides the physical-left shadow instead.
    expect(leftShadow).toHaveClass('opacity-100')
    expect(rightShadow).toHaveClass('opacity-0')

    scroller.scrollLeft = -1200 // RTL scrollLeft runs negative toward the reading-start edge
    fireEvent.scroll(scroller)

    expect(leftShadow).toHaveClass('opacity-0')
    expect(rightShadow).toHaveClass('opacity-100')
  })
})
