import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@/shared/i18n'
import { ConfirmDialog } from './ConfirmDialog'

describe('ConfirmDialog', () => {
  it('renders the title, message, and calls onConfirm when confirmed', async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete factory"
        message="This cannot be undone."
        onConfirm={onConfirm}
        isConfirming={false}
        hasError={false}
        errorMessage=""
      />,
    )

    expect(screen.getByRole('heading', { name: 'Delete factory' })).toBeInTheDocument()
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /^delete$/i }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it('shows the error message and disables confirm while confirming', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete factory"
        message="This cannot be undone."
        onConfirm={() => {}}
        isConfirming
        hasError
        errorMessage="Delete failed."
      />,
    )

    expect(screen.getByText('Delete failed.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /saving/i })).toBeDisabled()
  })

  it('renders errorDetail as a second line below the curated errorMessage', () => {
    render(
      <ConfirmDialog
        open
        onOpenChange={() => {}}
        title="Delete factory"
        message="This cannot be undone."
        onConfirm={() => {}}
        isConfirming={false}
        hasError
        errorMessage="Delete failed."
        errorDetail="This factory still has active work orders."
      />,
    )

    const banner = screen.getByText(/delete failed/i)
    expect(banner).toHaveTextContent('Delete failed.')
    expect(banner).toHaveTextContent('This factory still has active work orders.')
  })

  it('closes via onOpenChange when Cancel is clicked', async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(
      <ConfirmDialog
        open
        onOpenChange={onOpenChange}
        title="Delete factory"
        message="This cannot be undone."
        onConfirm={() => {}}
        isConfirming={false}
        hasError={false}
        errorMessage=""
      />,
    )

    await user.click(screen.getByRole('button', { name: /^cancel$/i }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
