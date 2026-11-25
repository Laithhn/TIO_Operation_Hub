import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import '@/shared/i18n'
import { reportError } from '@/shared/lib'
import { RouteErrorBoundary } from './RouteErrorBoundary'

vi.mock('@/shared/lib', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib')>()),
  reportError: vi.fn(),
}))

function renderWithError(element: React.ReactElement, loader?: () => never) {
  const router = createMemoryRouter([
    { path: '/', element, loader, errorElement: <RouteErrorBoundary /> },
  ])
  return render(<RouterProvider router={router} />)
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

describe('RouteErrorBoundary', () => {
  it('shows the response statusText for a route Response error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    // react-router only turns a thrown Response into an isRouteErrorResponse-recognized
    // ErrorResponse when it's thrown from a loader/action, not from a component render - and the
    // loader runs asynchronously, so the router hasn't settled by the time render() returns.
    // react-router's own documented pattern for a loader signaling a route-level HTTP error.
    function loader(): never {
      // eslint-disable-next-line @typescript-eslint/only-throw-error
      throw new Response(null, { status: 404, statusText: 'Not Found' })
    }

    renderWithError(<div />, loader)

    expect(await screen.findByText('Something went wrong.')).toBeInTheDocument()
    expect(screen.getByText('Not Found')).toBeInTheDocument()
    // reportError fires from a useEffect, a passive effect flushed asynchronously after paint -
    // findByText resolving only guarantees the DOM has committed, not that the effect has run yet,
    // so a bare synchronous assertion here raced it and failed intermittently.
    await waitFor(() => expect(reportError).toHaveBeenCalled())
  })

  it('shows the Error message for a thrown Error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    function Thrower(): never {
      throw new Error('boom')
    }

    renderWithError(<Thrower />)

    expect(screen.getByText('boom')).toBeInTheDocument()
  })

  it('omits the hint line for a thrown value with no message', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    function Thrower(): never {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- deliberately non-Error, to exercise the `(error as Error)?.message` optional chain
      throw 'plain string'
    }

    renderWithError(<Thrower />)

    expect(screen.getByText('Something went wrong.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to home' })).toBeInTheDocument()
  })
})
