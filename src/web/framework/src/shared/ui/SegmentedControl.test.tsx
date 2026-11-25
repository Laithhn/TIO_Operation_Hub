import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SegmentedControl } from './SegmentedControl'

const OPTIONS = [
  { value: 'all', label: 'All Cities' },
  { value: 'c1', label: 'Abu Dhabi' },
]

describe('SegmentedControl', () => {
  it('renders one toggle button per option inside a named group', () => {
    render(
      <SegmentedControl
        value="all"
        onValueChange={vi.fn()}
        options={OPTIONS}
        aria-label="Filter by city"
      />,
    )

    const group = screen.getByRole('group', { name: 'Filter by city' })
    expect(group).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('marks only the selected option as pressed', () => {
    render(
      <SegmentedControl
        value="c1"
        onValueChange={vi.fn()}
        options={OPTIONS}
        aria-label="Filter by city"
      />,
    )

    expect(screen.getByRole('button', { name: 'Abu Dhabi' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: 'All Cities' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('emits the clicked option value', async () => {
    const onValueChange = vi.fn()
    const user = userEvent.setup()
    render(
      <SegmentedControl
        value="all"
        onValueChange={onValueChange}
        options={OPTIONS}
        aria-label="Filter by city"
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Abu Dhabi' }))

    expect(onValueChange).toHaveBeenCalledWith('c1')
  })

  // No aria-controls anywhere - the whole reason this exists instead of Tabs, which would point
  // every trigger at a panel that does not exist here.
  it('never emits a dangling aria-controls', () => {
    render(
      <SegmentedControl
        value="all"
        onValueChange={vi.fn()}
        options={OPTIONS}
        aria-label="Filter by city"
      />,
    )

    for (const button of screen.getAllByRole('button')) {
      expect(button).not.toHaveAttribute('aria-controls')
    }
  })
})
