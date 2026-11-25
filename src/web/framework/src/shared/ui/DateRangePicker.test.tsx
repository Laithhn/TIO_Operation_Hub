import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { DateRange } from 'react-day-picker'
import { computeRange } from './dateRangePresets'
import { DateRangePicker } from './DateRangePicker'

// The trigger always has this fixed aria-label (the default English `ariaLabel` label), regardless
// of its dynamic visible text - so querying by role+name never collides with a same-named preset
// row inside the open popover (e.g. both the trigger and the "All time" row can show "All time"
// as visible text at once).
const TRIGGER = { role: 'button' as const, name: 'Date range filter' }

describe('DateRangePicker', () => {
  it('shows "All time" by default and lists the presets once opened', async () => {
    const user = userEvent.setup()
    render(<DateRangePicker />)
    expect(screen.getByRole(TRIGGER.role, { name: TRIGGER.name })).toHaveTextContent('All time')

    await user.click(screen.getByRole(TRIGGER.role, { name: TRIGGER.name }))
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Last 28 days' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Custom' })).toBeInTheDocument()
  })

  it('stages a preset without calling onChange until Apply is clicked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    // The component resolves `today` internally at render time - capture it the same way here so
    // the expected range matches even if the two calls straddle a millisecond boundary.
    const today = new Date()
    render(<DateRangePicker onChange={onChange} />)

    await user.click(screen.getByRole(TRIGGER.role, { name: TRIGGER.name }))
    await user.click(screen.getByRole('button', { name: 'Last 7 days' }))
    expect(onChange).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(onChange).toHaveBeenCalledTimes(1)
    const applied = onChange.mock.calls[0][0] as DateRange
    const expected = computeRange('last7', today)!
    expect(applied.from?.toDateString()).toBe(expected.from?.toDateString())
    expect(applied.to?.toDateString()).toBe(expected.to?.toDateString())
  })

  it('discards a staged change on Cancel', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateRangePicker onChange={onChange} />)

    await user.click(screen.getByRole(TRIGGER.role, { name: TRIGGER.name }))
    await user.click(screen.getByRole('button', { name: 'Last 7 days' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole(TRIGGER.role, { name: TRIGGER.name })).toHaveTextContent('All time')
  })

  it('discards a staged change when closed via outside click', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <div>
        <DateRangePicker onChange={onChange} />
        <button type="button">outside</button>
      </div>,
    )

    await user.click(screen.getByRole(TRIGGER.role, { name: TRIGGER.name }))
    await user.click(screen.getByRole('button', { name: 'Last 7 days' }))
    await user.click(screen.getByRole('button', { name: 'outside' }))

    expect(onChange).not.toHaveBeenCalled()
  })

  it('shows the active preset as a badge on the trigger and highlights it in the list', async () => {
    const user = userEvent.setup()
    // "Last week" deliberately, not "Last 7 days": matchPreset returns the FIRST preset whose
    // range equals the value, and on a Saturday "Last 7 days" is byte-identical to the
    // earlier-ordered "This week (Sun-Today)", so that choice made this assertion fail one day a
    // week. A fully-elapsed previous week can never coincide with a preset that ends today.
    const value = computeRange('lastWeek', new Date())
    const label = 'Last week (Sun-Sat)'
    render(<DateRangePicker value={value} />)

    expect(screen.getByRole(TRIGGER.role, { name: TRIGGER.name })).toHaveTextContent(label)

    await user.click(screen.getByRole(TRIGGER.role, { name: TRIGGER.name }))
    expect(screen.getByRole('button', { name: label })).toHaveClass('bg-accent')
  })

  it('clears the range via the All time row', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const value = computeRange('last7', new Date())
    render(<DateRangePicker value={value} onChange={onChange} />)

    await user.click(screen.getByRole(TRIGGER.role, { name: TRIGGER.name }))
    await user.click(screen.getByRole('button', { name: 'All time' }))
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    expect(onChange).toHaveBeenCalledWith({})
  })

  it('lets the user manually pick a day on the calendar and apply it', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateRangePicker onChange={onChange} />)

    await user.click(screen.getByRole(TRIGGER.role, { name: TRIGGER.name }))
    const grid = (await screen.findAllByRole('grid'))[0]
    const dayButton = within(grid)
      .getAllByRole('button')
      .find((button) => button.textContent === '15')
    await user.click(dayButton!)
    await user.click(screen.getByRole('button', { name: 'Apply' }))

    const applied = onChange.mock.calls[0][0] as DateRange
    expect(applied.from?.getDate()).toBe(15)
    expect(applied.to?.getDate()).toBe(15)
  })

  it('respects the disabled prop', () => {
    render(<DateRangePicker disabled />)
    expect(screen.getByRole(TRIGGER.role, { name: TRIGGER.name })).toBeDisabled()
  })
})
