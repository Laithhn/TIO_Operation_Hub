import { describe, expect, it } from 'vitest'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTestStore, renderWithDataRouter } from '@/test/renderWithProviders'
import { setMenu } from '@/entities/menu'
import { setPermissions } from '@/entities/permission'
import { toggleFocusMode } from '@/features/focus-mode'
import { AppLayout } from './AppLayout'
import { SidePanelContext } from './sidePanelSlot'

const MENU = [
  {
    id: 'dashboard',
    labelKey: 'nav.dashboard',
    icon: 'layout-dashboard',
    children: [{ id: 'dashboard-home', labelKey: 'nav.dashboardHome', route: '/' }],
  },
]

// AppLayout reads useNavigation/useMatches, which need a data router - render it as a layout
// route the way app/router/index.tsx does, not inside <MemoryRouter>. The handle under test
// belongs to the *child* route (AppLayout reads its child's handle, not its own).
function renderLayout({ handle }: { handle?: Record<string, unknown> } = {}) {
  const store = createTestStore()
  store.dispatch(setMenu(MENU))
  store.dispatch(setPermissions([]))

  return renderWithDataRouter(<AppLayout />, {
    store,
    children: [{ index: true, element: <div data-testid="page-content" />, handle }],
  })
}

describe('AppLayout', () => {
  it('renders header, top nav, breadcrumb strip, and the routed page content', () => {
    renderLayout()

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    // MENU is domain-shaped (one route-less group with children), so the header shows the
    // Dashboard domain's pages and the centre logo becomes the domain picker's trigger
    expect(screen.getByRole('link', { name: 'Home Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Choose domain' })).toBeInTheDocument()
    expect(screen.getByTestId('page-content')).toBeInTheDocument()
    // floating nav only appears when the top nav is off-screen (focus mode)
    expect(screen.queryByRole('navigation', { name: 'Floating' })).not.toBeInTheDocument()
  })

  it('opens the domain picker from the header logo, keeping the top nav in place', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Choose domain' }))

    expect(await screen.findByRole('dialog', { name: 'Choose a domain' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Floating' })).not.toBeInTheDocument()
  })

  it('opens the mobile drawer from the hamburger button', async () => {
    const user = userEvent.setup()
    renderLayout()

    await user.click(screen.getByRole('button', { name: 'Open menu' }))

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  it('hides the chrome in focus mode and shows the floating nav instead', () => {
    const { store, container } = renderLayout()

    // the header no longer carries a fullscreen toggle, so enter focus mode through the store
    act(() => {
      store.dispatch(toggleFocusMode())
    })

    expect(store.getState().focusMode.isActive).toBe(true)
    // header stays mounted but its container collapses to zero height
    expect(container.querySelector('.h-0')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Floating' })).toBeInTheDocument()
  })

  it('renders chromeless routes full-bleed with the chrome still visible', () => {
    const { container } = renderLayout({ handle: { chromeless: true } })

    // V1.18.0: chromeless means "content is full-bleed", not "no chrome" - the finalized design
    // keeps the header/top nav/breadcrumb strip over a full-bleed page (e.g. the home map). See
    // docs/decisions/top-nav-shell-over-sidebar.md.
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(container.querySelector('.h-0')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Floating' })).not.toBeInTheDocument()
    // main content drops its padding for full-bleed pages
    expect(screen.getByRole('main')).not.toHaveClass('p-4')
  })

  it("draws the application's side panel beside the page, after it", () => {
    const store = createTestStore()
    store.dispatch(setMenu(MENU))
    store.dispatch(setPermissions([]))
    renderWithDataRouter(
      <SidePanelContext.Provider value={<aside aria-label="Assistant" />}>
        <AppLayout />
      </SidePanelContext.Provider>,
      { store, children: [{ index: true, element: <div data-testid="page-content" /> }] },
    )

    const panel = screen.getByRole('complementary', { name: 'Assistant' })
    // in the page's row, at its end
    expect(screen.getByRole('main').compareDocumentPosition(panel)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })
})
