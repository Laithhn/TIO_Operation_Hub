import { describe, expect, it } from 'vitest'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithDataRouter } from '@/test/renderWithProviders'
import { FocusModeToggle } from '@/features/focus-mode'
import { brand } from '@/shared/config'
import { RootLayout } from './RootLayout'
import { setFooterSlot } from './footerSlot'

// RootLayout wraps every top-level route so AppFooter (mounted here, once) renders app-wide - see
// CLAUDE.md's Footer hard rule. Footer visibility no longer depends on `chromeless` (V1.18.0 - see
// the `chromeless` redefinition in docs/decisions/top-nav-shell-over-sidebar.md): only focus mode
// collapses it now, which is why this only needs a data router for FocusModeToggle's own hooks,
// not for reading a route handle any more.
function renderRoot() {
  return renderWithDataRouter(<RootLayout />, {
    children: [
      {
        index: true,
        element: (
          <>
            <div data-testid="page-content" />
            <FocusModeToggle />
          </>
        ),
      },
    ],
  })
}

describe('RootLayout', () => {
  it('renders the routed child content and the footer at full height', () => {
    const { container } = renderRoot()

    expect(screen.getByTestId('page-content')).toBeInTheDocument()
    expect(screen.getByText(brand.companyName)).toBeInTheDocument()
    expect(container.querySelector('.h-0')).not.toBeInTheDocument()
  })

  it('collapses the footer in focus mode while keeping it mounted', async () => {
    const user = userEvent.setup()
    const { container } = renderRoot()

    await user.click(screen.getByRole('button', { name: 'Enter full screen' }))

    expect(container.querySelector('.h-0')).toBeInTheDocument()
    expect(screen.getByText(brand.companyName)).toBeInTheDocument()
  })

  it('restores the footer when focus mode is exited', async () => {
    const user = userEvent.setup()
    const { container } = renderRoot()

    await user.click(screen.getByRole('button', { name: 'Enter full screen' }))
    expect(container.querySelector('.h-0')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Exit full screen' }))
    expect(container.querySelector('.h-0')).not.toBeInTheDocument()
  })

  it('shows the footer in the slot a layout offers, once', () => {
    renderRoot()
    const slot = document.createElement('div')
    document.body.append(slot)

    act(() => setFooterSlot(slot))
    expect(within(slot).getByText(brand.companyName)).toBeInTheDocument()
    expect(screen.getAllByText(brand.companyName)).toHaveLength(1)

    act(() => setFooterSlot(null))
    slot.remove()
    expect(screen.getByText(brand.companyName)).toBeInTheDocument()
  })
})
