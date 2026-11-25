import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Loadable } from './Loadable'

describe('Loadable', () => {
  it('renders a loading placeholder when isLoading', () => {
    render(
      <Loadable isLoading isEmpty={false} emptyMessage="No items">
        <div>content</div>
      </Loadable>,
    )
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.queryByText('content')).not.toBeInTheDocument()
  })

  it('renders the empty message when isEmpty and not loading', () => {
    render(
      <Loadable isLoading={false} isEmpty emptyMessage="No items">
        <div>content</div>
      </Loadable>,
    )
    expect(screen.getByText('No items')).toBeInTheDocument()
    expect(screen.queryByText('content')).not.toBeInTheDocument()
  })

  it('renders the children when neither loading nor empty', () => {
    render(
      <Loadable isLoading={false} isEmpty={false} emptyMessage="No items">
        <div>content</div>
      </Loadable>,
    )
    expect(screen.getByText('content')).toBeInTheDocument()
  })
})
