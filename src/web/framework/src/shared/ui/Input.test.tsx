import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Input } from './Input'

describe('Input', () => {
  it('is the md size by default', () => {
    render(<Input aria-label="Name" placeholder="Jane" />)

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveClass('h-10', 'text-sm')
  })

  it('takes the display step of the type scale at the lg size', () => {
    render(<Input aria-label="Plate number" placeholder="12345" uiSize="lg" />)

    const input = screen.getByRole('textbox', { name: 'Plate number' })
    expect(input).toHaveClass('h-16', 'text-3xl')
    expect(input).not.toHaveClass('text-sm')
  })

  it('marks an invalid entry', () => {
    render(<Input aria-label="Email" placeholder="you@example.com" invalid />)

    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAttribute('aria-invalid', 'true')
  })
})
