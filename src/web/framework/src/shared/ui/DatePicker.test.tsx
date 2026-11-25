import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DatePicker } from './DatePicker'

function clickDay(day: number, user: ReturnType<typeof userEvent.setup>) {
  const grid = screen.getByRole('grid')
  const dayButton = within(grid)
    .getAllByRole('button')
    .find((button) => button.textContent === String(day))
  expect(dayButton).toBeDefined()
  return user.click(dayButton!)
}

describe('DatePicker', () => {
  it('shows the placeholder without a value and the formatted date with one', () => {
    const date = new Date(2026, 5, 10)
    const { rerender } = render(<DatePicker placeholder="Pick a date" />)
    expect(screen.getByRole('button')).toHaveTextContent('Pick a date')

    rerender(<DatePicker value={date} />)
    expect(screen.getByRole('button')).toHaveTextContent(date.toLocaleDateString())
  })

  it('opens a calendar, selects a day, and closes', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DatePicker onChange={onChange} />)

    await user.click(screen.getByRole('button'))
    expect(await screen.findByRole('grid')).toBeInTheDocument()

    // The calendar opens at today's month, so day 15 resolves within it.
    await clickDay(15, user)

    expect(onChange).toHaveBeenCalledTimes(1)
    const picked = onChange.mock.calls[0][0] as Date
    const today = new Date()
    expect(picked.getDate()).toBe(15)
    expect(picked.getMonth()).toBe(today.getMonth())
    expect(picked.getFullYear()).toBe(today.getFullYear())
    expect(screen.queryByRole('grid')).not.toBeInTheDocument()
  })

  it('jumps to another month/year via the themed dropdowns', async () => {
    const user = userEvent.setup()
    render(<DatePicker value={new Date(2026, 5, 10)} onChange={() => {}} />)

    await user.click(screen.getByRole('button'))

    // The month/year dropdowns are our own Radix Select (CalendarDropdown), not a native <select>.
    const dropdowns = screen.getAllByRole('combobox')
    expect(dropdowns.length).toBeGreaterThanOrEqual(2)

    await user.click(dropdowns[0])
    const listbox = await screen.findByRole('listbox')
    await user.click(within(listbox).getByRole('option', { name: 'January' }))

    // The calendar switched months without closing.
    expect(screen.getByRole('grid')).toBeInTheDocument()
  })

  it('respects the disabled prop', () => {
    render(<DatePicker disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
  })
})
