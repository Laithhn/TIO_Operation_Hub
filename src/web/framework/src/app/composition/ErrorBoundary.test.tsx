import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import '@/shared/i18n'
import { reportError } from '@/shared/lib'
import { ErrorBoundary } from './ErrorBoundary'

vi.mock('@/shared/lib', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib')>()),
  reportError: vi.fn(),
}))

const mockedReportError = vi.mocked(reportError)

function Thrower(): never {
  throw new Error('boom')
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('ErrorBoundary', () => {
  it('renders children when nothing throws', () => {
    render(
      <ErrorBoundary>
        <div>safe content</div>
      </ErrorBoundary>,
    )

    expect(screen.getByText('safe content')).toBeInTheDocument()
  })

  it('renders a fallback with the error message and reports it, once a child throws', () => {
    // React logs the caught error to console.error itself - silence it so the test output stays
    // clean, same as other error-boundary tests in this repo.
    vi.spyOn(console, 'error').mockImplementation(() => {})

    render(
      <ErrorBoundary>
        <Thrower />
      </ErrorBoundary>,
    )

    expect(screen.getByText('Something went wrong.')).toBeInTheDocument()
    expect(screen.getByText('boom')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    expect(mockedReportError).toHaveBeenCalledTimes(1)
    const [error, context] = mockedReportError.mock.calls[0]
    expect(error).toBeInstanceOf(Error)
    expect(typeof context?.componentStack).toBe('string')
  })
})
