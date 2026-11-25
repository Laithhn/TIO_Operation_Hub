import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { RouterProvider } from 'react-router/dom'
import { createMemoryRouter } from 'react-router'
import { PageProgressBar } from './PageProgressBar'

// useNavigation only works under a data router (RouterProvider), not <MemoryRouter>.
function renderInDataRouter() {
  const router = createMemoryRouter([{ path: '/', element: <PageProgressBar /> }])
  return render(<RouterProvider router={router} />)
}

describe('PageProgressBar', () => {
  it('renders hidden and collapsed while navigation is idle', () => {
    renderInDataRouter()
    const bar = screen.getByRole('progressbar', { hidden: true })
    expect(bar).toHaveAttribute('aria-hidden', 'true')
    expect(bar).toHaveClass('scale-x-0')
  })
})
