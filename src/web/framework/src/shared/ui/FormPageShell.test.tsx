import type { FormEvent, ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router'
import { renderWithProviders } from '@/test/renderWithProviders'
import { FormPageShell } from './FormPageShell'

interface HarnessProps {
  onSubmit?: (event: FormEvent) => void
  submitError?: boolean
  isSubmitting?: boolean
  errorDetail?: string
  children?: ReactNode
}

function Harness(props: HarnessProps = {}) {
  return (
    <FormPageShell
      title="New Thing"
      backTo="/things"
      onSubmit={props.onSubmit ?? vi.fn()}
      submitError={props.submitError ?? false}
      isSubmitting={props.isSubmitting ?? false}
      errorDetail={props.errorDetail}
    >
      {props.children ?? <div>form fields</div>}
    </FormPageShell>
  )
}

describe('FormPageShell', () => {
  it('renders the title, children, and Create/Cancel buttons', () => {
    renderWithProviders(<Harness />)

    expect(screen.getByRole('heading', { name: 'New Thing' })).toBeInTheDocument()
    expect(screen.getByText('form fields')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^create$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^cancel$/i })).toBeInTheDocument()
  })

  it('shows the submit-error banner when submitError is true', () => {
    renderWithProviders(<Harness submitError />)

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument()
  })

  it('shows errorDetail as a second line below the default banner text', () => {
    renderWithProviders(<Harness submitError errorDetail="A role with this name already exists." />)

    const banner = screen.getByText(/something went wrong/i)
    expect(banner).toHaveTextContent('Something went wrong.')
    expect(banner).toHaveTextContent('A role with this name already exists.')
  })

  it('shows a saving state and disables the submit button while isSubmitting', () => {
    renderWithProviders(<Harness isSubmitting />)

    const submitButton = screen.getByRole('button', { name: /saving/i })
    expect(submitButton).toBeDisabled()
  })

  it('calls onSubmit when the form is submitted', async () => {
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault())
    const user = userEvent.setup()
    renderWithProviders(<Harness onSubmit={onSubmit} />)

    await user.click(screen.getByRole('button', { name: /^create$/i }))

    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('navigates to backTo when Back or Cancel is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(
      <Routes>
        <Route path="/things/new" element={<Harness />} />
        <Route path="/things" element={<div>THINGS_LIST_PAGE</div>} />
      </Routes>,
      { route: '/things/new' },
    )

    await user.click(screen.getByRole('button', { name: /^cancel$/i }))

    expect(await screen.findByText('THINGS_LIST_PAGE')).toBeInTheDocument()
  })
})
