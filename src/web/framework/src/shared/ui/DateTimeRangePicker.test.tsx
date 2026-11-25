import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { formatDateTime } from './DateTimePicker'
import { DateTimeRangePicker, type DateTimeRange } from './DateTimeRangePicker'

const range: DateTimeRange = {
  from: new Date(2026, 5, 10, 9, 15),
  to: new Date(2026, 5, 12, 17, 45),
}

describe('DateTimeRangePicker', () => {
  it('shows the placeholder without a value and the formatted range with one', () => {
    const { rerender } = render(<DateTimeRangePicker />)
    expect(screen.getByRole('button')).toHaveTextContent('Pick a date & time range')

    rerender(<DateTimeRangePicker value={range} />)
    const label = screen.getByRole('button').textContent ?? ''
    expect(label).toContain(formatDateTime(range.from!))
    expect(label).toContain(formatDateTime(range.to!))
  })

  it('shows an open-ended range while only from is picked', () => {
    render(<DateTimeRangePicker value={{ from: range.from }} />)
    expect(screen.getByRole('button')).toHaveTextContent('...')
  })

  // These four tests each drive multiple nested Radix Popover+Select open/close cycles - real
  // interactions, not a hang (confirmed by stress-running the full suite with a raised
  // testTimeout: every case still resolves in 2-3s, just occasionally over the global 15000ms
  // default under heavy CI machine contention, since a self-hosted agent runs many worker
  // processes concurrently). A generous per-test timeout absorbs that contention without masking
  // a real deadlock.
  it('starts a new range from a picked day, defaulting the time to now', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateTimeRangePicker onChange={onChange} />)

    await user.click(screen.getByRole('button'))
    const grid = (await screen.findAllByRole('grid'))[0]
    const dayButton = within(grid)
      .getAllByRole('button')
      .find((button) => button.textContent === '15')
    await user.click(dayButton!)

    // react-day-picker's range mode treats a single click as a one-day range.
    const next = onChange.mock.calls[0][0] as DateTimeRange
    expect(next.from?.getDate()).toBe(15)
    expect(next.to?.getDate()).toBe(15)
  }, 30000)

  it("changes the from end's hour while preserving everything else", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateTimeRangePicker value={range} onChange={onChange} />)

    await user.click(screen.getByRole('button'))
    const hourSelects = screen.getAllByRole('combobox', { name: 'Hour' })
    await user.click(hourSelects[0])
    await user.click(within(await screen.findByRole('listbox')).getByRole('option', { name: '06' }))

    const next = onChange.mock.calls[0][0] as DateTimeRange
    expect(next.from?.getHours()).toBe(6)
    expect(next.from?.getMinutes()).toBe(15)
    expect(next.to).toEqual(range.to)
  }, 30000)

  it("changes the to end's minutes while preserving everything else", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateTimeRangePicker value={range} onChange={onChange} />)

    await user.click(screen.getByRole('button'))
    const minuteSelects = screen.getAllByRole('combobox', { name: 'Minute' })
    await user.click(minuteSelects[1])
    await user.click(within(await screen.findByRole('listbox')).getByRole('option', { name: '30' }))

    const next = onChange.mock.calls[0][0] as DateTimeRange
    expect(next.to?.getHours()).toBe(17)
    expect(next.to?.getMinutes()).toBe(30)
    expect(next.from).toEqual(range.from)
  }, 30000)

  it("changes the from end's minutes and the to end's hour", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateTimeRangePicker value={range} onChange={onChange} />)

    await user.click(screen.getByRole('button'))

    await user.click(screen.getAllByRole('combobox', { name: 'Minute' })[0])
    await user.click(within(await screen.findByRole('listbox')).getByRole('option', { name: '00' }))
    let next = onChange.mock.calls.at(-1)![0] as DateTimeRange
    expect(next.from?.getMinutes()).toBe(0)

    await user.click(screen.getAllByRole('combobox', { name: 'Hour' })[1])
    await user.click(within(await screen.findByRole('listbox')).getByRole('option', { name: '20' }))
    next = onChange.mock.calls.at(-1)![0] as DateTimeRange
    expect(next.to?.getHours()).toBe(20)
  }, 30000)

  it('respects the disabled prop', () => {
    render(<DateTimeRangePicker disabled />)
    expect(screen.getByRole('button')).toBeDisabled()
  })
})
