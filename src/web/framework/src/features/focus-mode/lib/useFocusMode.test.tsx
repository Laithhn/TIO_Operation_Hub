import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import { useFocusMode } from './useFocusMode'
import { FocusModeToggle } from '../ui/FocusModeToggle'

function Probe() {
  const { isActive } = useFocusMode()
  return (
    <>
      <span data-testid="state">{isActive ? 'active' : 'inactive'}</span>
      <FocusModeToggle />
    </>
  )
}

describe('useFocusMode', () => {
  it('toggles on and off via the toggle button', async () => {
    const user = userEvent.setup()
    renderWithProviders(<Probe />)

    expect(screen.getByTestId('state')).toHaveTextContent('inactive')

    await user.click(screen.getByRole('button', { name: 'Enter full screen' }))
    expect(screen.getByTestId('state')).toHaveTextContent('active')

    await user.click(screen.getByRole('button', { name: 'Exit full screen' }))
    expect(screen.getByTestId('state')).toHaveTextContent('inactive')
  })

  it.each(['Escape', 'F11'])('exits focus mode via the %s key', async (key) => {
    const user = userEvent.setup()
    renderWithProviders(<Probe />)
    await user.click(screen.getByRole('button', { name: 'Enter full screen' }))

    fireEvent.keyDown(window, { key })

    expect(screen.getByTestId('state')).toHaveTextContent('inactive')
  })

  it('ignores Escape while focus mode is inactive', () => {
    renderWithProviders(<Probe />)

    fireEvent.keyDown(window, { key: 'Escape' })

    expect(screen.getByTestId('state')).toHaveTextContent('inactive')
  })
})
