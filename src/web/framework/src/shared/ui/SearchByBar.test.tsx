import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchByBar, SearchByBarToggle } from './SearchByBar'

const KINDS = [
  { value: 'id', label: 'Person ID', hint: 'e.g. 104700007', placeholder: 'Enter a person ID' },
  { value: 'phone', label: 'Phone number', placeholder: '+971 5X XXX XXXX' },
]

/** The bar with its kind kept here, and a phone number's MOI toggle. */
function Harness({ onSearch }: Readonly<{ onSearch: (kind: string, value: string) => void }>) {
  const [kind, setKind] = useState('id')
  const [isMoi, setMoi] = useState(false)
  return (
    <SearchByBar
      kinds={KINDS}
      kind={kind}
      onKindChange={setKind}
      onSearch={onSearch}
      trailing={
        kind === 'phone' && (
          <SearchByBarToggle label="MOI" checked={isMoi} onCheckedChange={setMoi} />
        )
      }
    />
  )
}

describe('SearchByBar', () => {
  it("names the value field after the picked kind and can't search an empty value", () => {
    render(<Harness onSearch={vi.fn()} />)

    expect(screen.getByRole('search', { name: 'Search' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Search by' })).toHaveTextContent('Person ID')
    // the trigger shows the name only, never the hint
    expect(screen.getByRole('combobox', { name: 'Search by' })).not.toHaveTextContent('e.g.')
    expect(screen.getByRole('searchbox', { name: 'Person ID' })).toHaveAttribute(
      'placeholder',
      'Enter a person ID',
    )
    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled()
  })

  it('searches the trimmed value by the picked kind, on Enter too', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<Harness onSearch={onSearch} />)

    await user.type(screen.getByRole('searchbox', { name: 'Person ID' }), '  104700007 {Enter}')
    expect(onSearch).toHaveBeenCalledWith('id', '104700007')
  })

  it("keeps the value when the kind changes and shows the kind's own fields", async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<Harness onSearch={onSearch} />)

    await user.type(screen.getByRole('searchbox', { name: 'Person ID' }), '0500000678')
    expect(screen.queryByRole('checkbox', { name: 'MOI' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'Search by' }))
    await user.click(screen.getByRole('option', { name: 'Phone number' }))
    expect(screen.getByRole('searchbox', { name: 'Phone number' })).toHaveValue('0500000678')

    await user.click(screen.getByRole('checkbox', { name: 'MOI' }))
    expect(screen.getByRole('checkbox', { name: 'MOI' })).toBeChecked()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(onSearch).toHaveBeenCalledWith('phone', '0500000678')
  })

  it('takes its own names, icons and search glass, and falls back for an unknown kind', () => {
    render(
      <SearchByBar
        kinds={[{ value: 'id', label: 'Person ID', icon: <svg data-testid="kind-icon" /> }]}
        kind="gone"
        onKindChange={vi.fn()}
        onSearch={vi.fn()}
        searchIcon={<svg data-testid="glass" />}
        labels={{ search: 'Find a person', searchBy: 'Look up by', submit: 'Go' }}
      />,
    )

    expect(screen.getByRole('search', { name: 'Find a person' })).toBeInTheDocument()
    // an unknown kind shows the first one
    expect(screen.getByRole('combobox', { name: 'Look up by' })).toHaveTextContent('Person ID')
    expect(screen.getByTestId('kind-icon')).toBeInTheDocument()
    // no placeholder of its own: the default one
    expect(screen.getByRole('searchbox', { name: 'Person ID' })).toHaveAttribute(
      'placeholder',
      'Enter a value',
    )
    expect(screen.getByRole('button', { name: 'Go' })).toBeDisabled()
    expect(screen.getAllByTestId('glass')).toHaveLength(2)
  })
})
