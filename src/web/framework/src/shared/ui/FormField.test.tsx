import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { FormField } from './FormField'

describe('FormField', () => {
  it('renders a real <label htmlFor> when htmlFor is given, pairing it with the control', () => {
    render(
      <FormField label="Owner" htmlFor="owner-input">
        <input id="owner-input" />
      </FormField>,
    )

    expect(screen.getByLabelText('Owner')).toBeInTheDocument()
  })

  it('falls back to a plain label (no htmlFor) when the control has no single focusable input', () => {
    render(
      <FormField label="Escalation level">
        <div data-testid="combobox-stub" />
      </FormField>,
    )

    expect(screen.getByText('Escalation level')).toBeInTheDocument()
    expect(screen.getByTestId('combobox-stub')).toBeInTheDocument()
  })

  it('shows the error hint when error is set', () => {
    render(
      <FormField label="Owner" htmlFor="owner-input" error="Owner is required">
        <input id="owner-input" />
      </FormField>,
    )

    expect(screen.getByText('Owner is required')).toBeInTheDocument()
  })

  it('renders no error hint when error is not set', () => {
    render(
      <FormField label="Owner" htmlFor="owner-input">
        <input id="owner-input" />
      </FormField>,
    )

    expect(screen.queryByText(/required/i)).not.toBeInTheDocument()
  })

  it('tints the label attention when edited', () => {
    render(
      <FormField label="Owner" htmlFor="owner-input" edited>
        <input id="owner-input" />
      </FormField>,
    )

    expect(screen.getByText('Owner')).toHaveClass('text-attention')
  })

  it('does not tint the label when edited is false', () => {
    render(
      <FormField label="Owner" htmlFor="owner-input">
        <input id="owner-input" />
      </FormField>,
    )

    expect(screen.getByText('Owner')).not.toHaveClass('text-attention')
  })

  it('tints the fallback Typography label attention when edited and htmlFor is absent', () => {
    render(
      <FormField label="Escalation level" edited>
        <div data-testid="combobox-stub" />
      </FormField>,
    )

    expect(screen.getByText('Escalation level')).toHaveClass('text-attention')
  })

  it('lets error outrank edited - no attention tint while an error is shown', () => {
    render(
      <FormField label="Owner" htmlFor="owner-input" edited error="Owner is required">
        <input id="owner-input" />
      </FormField>,
    )

    expect(screen.getByText('Owner')).not.toHaveClass('text-attention')
    expect(screen.getByText('Owner is required')).toHaveClass('text-attention-high')
  })
})
