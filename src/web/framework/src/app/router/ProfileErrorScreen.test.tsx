import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import { ProfileErrorScreen } from './ProfileErrorScreen'

// jsdom's window.location.reload is non-configurable, so vi.spyOn(window.location, 'reload')
// throws "Cannot redefine property" - replace the whole `location` object instead, restoring it
// afterwards so other test files aren't affected (Vitest reuses one jsdom window per test file).
const originalLocation = window.location
let reload: ReturnType<typeof vi.fn>

beforeEach(() => {
  reload = vi.fn()
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { ...originalLocation, reload },
  })
})

afterEach(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: originalLocation })
})

describe('ProfileErrorScreen', () => {
  it('renders a translated error message as an alert', () => {
    renderWithProviders(<ProfileErrorScreen />)

    expect(screen.getByRole('alert')).toHaveTextContent(/couldn't load your profile/i)
  })

  it('reloads the page when Retry is clicked', async () => {
    const user = userEvent.setup()
    renderWithProviders(<ProfileErrorScreen />)

    await user.click(screen.getByRole('button', { name: /retry/i }))

    expect(reload).toHaveBeenCalledTimes(1)
  })
})
