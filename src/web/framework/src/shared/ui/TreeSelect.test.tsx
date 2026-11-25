import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TreeSelect, type TreeSelectNode } from './TreeSelect'

// Same virtualizer stub as Table.test.tsx: jsdom has no layout engine, so the scroll container
// measures 0x0 and TanStack Virtual would never mount any rows - render them all instead.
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

const nodes: TreeSelectNode[] = [
  {
    id: 'cameras',
    label: 'Cameras',
    children: [
      { id: 'cam-1', label: 'Gate camera' },
      { id: 'cam-2', label: 'Tower camera' },
    ],
  },
  { id: 'radar-1', label: 'Radar unit' },
]

describe('TreeSelect', () => {
  it('shows the placeholder with nothing selected and the count once selected', () => {
    const { rerender } = render(<TreeSelect nodes={nodes} value={[]} onChange={() => {}} />)
    expect(screen.getByRole('button')).toHaveTextContent('Select items...')

    rerender(<TreeSelect nodes={nodes} value={['cam-1', 'radar-1']} onChange={() => {}} />)
    expect(screen.getByRole('button')).toHaveTextContent('2 selected')
  })

  it('lists groups and leaves and toggles a leaf on click', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TreeSelect nodes={nodes} value={[]} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /select items/i }))
    const listbox = await screen.findByRole('listbox')
    // group row + 2 children + standalone leaf
    expect(within(listbox).getAllByRole('option')).toHaveLength(4)

    await user.click(within(listbox).getByRole('option', { name: 'Gate camera' }))
    expect(onChange).toHaveBeenCalledWith(['cam-1'])
  })

  it('deselects an already-selected leaf', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TreeSelect nodes={nodes} value={['cam-1']} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /1 selected/i }))
    await user.click(screen.getByRole('option', { name: 'Gate camera' }))

    expect(onChange).toHaveBeenCalledWith([])
  })

  it('selects and deselects a whole group at once', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(<TreeSelect nodes={nodes} value={[]} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /select items/i }))
    await user.click(screen.getByRole('option', { name: 'Cameras' }))
    expect(onChange).toHaveBeenLastCalledWith(expect.arrayContaining(['cam-1', 'cam-2']))

    rerender(<TreeSelect nodes={nodes} value={['cam-1', 'cam-2']} onChange={onChange} />)
    await user.click(screen.getByRole('option', { name: 'Cameras' }))
    expect(onChange).toHaveBeenLastCalledWith([])
  })

  it('marks a partially-selected group as selected (indeterminate)', async () => {
    const user = userEvent.setup()
    render(<TreeSelect nodes={nodes} value={['cam-1']} onChange={() => {}} />)

    await user.click(screen.getByRole('button', { name: /1 selected/i }))

    expect(screen.getByRole('option', { name: 'Cameras' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('option', { name: 'Tower camera' })).toHaveAttribute(
      'aria-selected',
      'false',
    )
  })

  it('filters by search - a matching child keeps its group header visible', async () => {
    const user = userEvent.setup()
    render(<TreeSelect nodes={nodes} value={[]} onChange={() => {}} />)

    await user.click(screen.getByRole('button', { name: /select items/i }))
    await user.type(screen.getByPlaceholderText('Search...'), 'tower')

    const listbox = screen.getByRole('listbox')
    const optionLabels = within(listbox)
      .getAllByRole('option')
      .map((el) => el.textContent)
    expect(optionLabels).toEqual(['Cameras', 'Tower camera'])
  })

  it('shows the no-results message when nothing matches', async () => {
    const user = userEvent.setup()
    render(<TreeSelect nodes={nodes} value={[]} onChange={() => {}} />)

    await user.click(screen.getByRole('button', { name: /select items/i }))
    await user.type(screen.getByPlaceholderText('Search...'), 'zzz')

    expect(screen.getByText('No results.')).toBeInTheDocument()
  })

  it('clears the whole selection via the clear button', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<TreeSelect nodes={nodes} value={['cam-1', 'radar-1']} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /2 selected/i }))
    await user.click(screen.getByRole('button', { name: /clear/i }))

    expect(onChange).toHaveBeenCalledWith([])
  })
})
