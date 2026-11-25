import { describe, expect, it, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Combobox, type ComboboxOption } from './Combobox'

const options: ComboboxOption[] = [
  { value: 'dubai', label: 'Dubai' },
  { value: 'abu-dhabi', label: 'Abu Dhabi' },
  { value: 'sharjah', label: 'Sharjah' },
  { value: 'ajman', label: 'Ajman', disabled: true },
]

describe('Combobox', () => {
  it('shows the placeholder until a value is selected', () => {
    render(<Combobox options={options} onChange={() => {}} />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Select an option...')
  })

  it('shows the selected option label in the trigger', () => {
    render(<Combobox options={options} value="sharjah" onChange={() => {}} />)
    expect(screen.getByRole('combobox')).toHaveTextContent('Sharjah')
  })

  it('opens, lists every option, and selects one', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Combobox options={options} onChange={onChange} />)

    await user.click(screen.getByRole('combobox'))
    const listbox = await screen.findByRole('listbox')
    expect(within(listbox).getAllByRole('option')).toHaveLength(4)

    await user.click(within(listbox).getByRole('option', { name: 'Abu Dhabi' }))

    expect(onChange).toHaveBeenCalledWith('abu-dhabi')
    // selecting closes the popover
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('filters options by the search text, case-insensitively', async () => {
    const user = userEvent.setup()
    render(<Combobox options={options} onChange={() => {}} />)

    await user.click(screen.getByRole('combobox'))
    await user.type(screen.getByPlaceholderText('Search...'), 'shar')

    const listbox = screen.getByRole('listbox')
    expect(within(listbox).getAllByRole('option')).toHaveLength(1)
    expect(within(listbox).getByRole('option', { name: 'Sharjah' })).toBeInTheDocument()
  })

  it('shows the no-results message when nothing matches', async () => {
    const user = userEvent.setup()
    render(<Combobox options={options} onChange={() => {}} />)

    await user.click(screen.getByRole('combobox'))
    await user.type(screen.getByPlaceholderText('Search...'), 'zzz')

    expect(screen.getByText('No results.')).toBeInTheDocument()
  })

  it('marks the selected option and disables disabled options', async () => {
    const user = userEvent.setup()
    render(<Combobox options={options} value="dubai" onChange={() => {}} />)

    await user.click(screen.getByRole('combobox'))

    expect(screen.getByRole('option', { name: 'Dubai' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('option', { name: 'Ajman' })).toBeDisabled()
  })

  it('clears the selection via the clear button when clearable', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<Combobox options={options} value="dubai" onChange={onChange} clearable />)

    await user.click(screen.getByRole('combobox'))
    await user.click(screen.getByRole('button', { name: /clear selection/i }))

    expect(onChange).toHaveBeenCalledWith('')
  })

  it('honors custom labels and the disabled prop', () => {
    render(
      <Combobox
        options={options}
        onChange={() => {}}
        disabled
        labels={{ placeholder: 'Pick a city...' }}
      />,
    )
    const trigger = screen.getByRole('combobox')
    expect(trigger).toHaveTextContent('Pick a city...')
    expect(trigger).toBeDisabled()
  })
})
