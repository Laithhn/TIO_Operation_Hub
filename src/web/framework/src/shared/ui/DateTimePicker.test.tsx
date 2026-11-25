import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { DateTimePicker, formatDateTime } from './DateTimePicker'

const value = new Date(2026, 5, 10, 8, 30)

describe('formatDateTime', () => {
  it('formats date and time together', () => {
    expect(formatDateTime(value)).toContain(value.toLocaleDateString())
  })
})

describe('DateTimePicker', () => {
  it('shows the placeholder without a value and the formatted date-time with one', () => {
    const { rerender } = render(<DateTimePicker />)
    expect(screen.getByRole('button')).toHaveTextContent('Pick a date & time')

    rerender(<DateTimePicker value={value} />)
    expect(screen.getByRole('button')).toHaveTextContent(formatDateTime(value))
  })

  it('changes the hour while preserving date and minutes', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateTimePicker value={value} onChange={onChange} />)

    await user.click(screen.getByRole('button'))
    await user.click(screen.getByRole('combobox', { name: 'Hour' }))
    await user.click(within(await screen.findByRole('listbox')).getByRole('option', { name: '09' }))

    const next = onChange.mock.calls[0][0] as Date
    expect(next.getHours()).toBe(9)
    expect(next.getMinutes()).toBe(30)
    expect(next.getDate()).toBe(10)
  })

  it('changes the minutes while preserving date and hour', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateTimePicker value={value} onChange={onChange} />)

    await user.click(screen.getByRole('button'))
    await user.click(screen.getByRole('combobox', { name: 'Minute' }))
    await user.click(within(await screen.findByRole('listbox')).getByRole('option', { name: '45' }))

    const next = onChange.mock.calls[0][0] as Date
    expect(next.getHours()).toBe(8)
    expect(next.getMinutes()).toBe(45)
  })

  it('selecting a day preserves the existing time of day', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateTimePicker value={value} onChange={onChange} />)

    await user.click(screen.getByRole('button'))
    const grid = await screen.findByRole('grid')
    const dayButton = within(grid)
      .getAllByRole('button')
      .find((button) => button.textContent === '15')
    await user.click(dayButton!)

    const next = onChange.mock.calls[0][0] as Date
    expect(next.getDate()).toBe(15)
    expect(next.getHours()).toBe(8)
    expect(next.getMinutes()).toBe(30)
  })
})
