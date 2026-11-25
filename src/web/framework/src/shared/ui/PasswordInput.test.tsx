import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/shared/i18n'
import { PasswordInput } from './PasswordInput'

describe('PasswordInput', () => {
  it('masks the value by default and reveals it via the toggle', async () => {
    const user = userEvent.setup()
    render(<PasswordInput placeholder="Password" />)

    const input = screen.getByPlaceholderText('Password')
    expect(input).toHaveAttribute('type', 'password')

    await user.click(screen.getByRole('button', { name: /show password/i }))
    expect(input).toHaveAttribute('type', 'text')

    await user.click(screen.getByRole('button', { name: /hide password/i }))
    expect(input).toHaveAttribute('type', 'password')
  })

  it('forwards typed input through to the underlying field', async () => {
    const user = userEvent.setup()
    render(<PasswordInput placeholder="Password" />)

    const input = screen.getByPlaceholderText('Password')
    await user.type(input, 'secret123')

    expect(input).toHaveValue('secret123')
  })

  it('pads for a leading icon when one is supplied', () => {
    render(<PasswordInput placeholder="Password" leadingIcon={<span data-testid="lock" />} />)

    expect(screen.getByTestId('lock')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Password')).toHaveClass('ps-9', 'pe-9')
  })
})
