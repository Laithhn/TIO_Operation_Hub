import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { setMenu, type MenuNode } from '@/entities/menu'
import { setPermissions } from '@/entities/permission'
import { setCurrentUser } from '@/entities/user'
import { SideMenu } from './SideMenu'

const MENU: MenuNode[] = [
  { id: 'home', labelKey: 'nav.dashboardHome', icon: 'layout-dashboard', route: '/' },
  {
    id: 'command-center',
    labelKey: 'nav.commandCenter',
    icon: 'radio',
    children: [
      { id: 'cc-heatmap', labelKey: 'nav.commandCenterHeatmap', route: '/command-center/heatmap' },
      { id: 'cc-alerts', labelKey: 'nav.commandCenterAlerts', route: '/command-center/alerts' },
    ],
  },
  {
    id: 'secret-area',
    labelKey: 'nav.enforcement',
    route: '/enforcement',
    requiredPermission: 'enforcement.view',
  },
]

const DOMAIN_MENU: MenuNode[] = [
  {
    id: 'dom-monitoring',
    labelKey: 'nav.monitoring',
    children: [{ id: 'm-home', labelKey: 'nav.dashboardHome', route: '/' }],
  },
  {
    id: 'dom-enforcement',
    labelKey: 'nav.enforcement',
    children: [{ id: 'e-queue', labelKey: 'nav.enforcementViolationQueue', route: '/queue' }],
  },
]

function renderSideMenu({
  menu = MENU,
  route = '/',
  isMobileOpen = false,
  onMobileOpenChange = vi.fn(),
  permissions = [] as string[],
  withUser = false,
}: {
  menu?: MenuNode[]
  route?: string
  isMobileOpen?: boolean
  onMobileOpenChange?: (open: boolean) => void
  permissions?: string[]
  withUser?: boolean
} = {}) {
  // Seed the store before rendering - a dispatch after render doesn't flush
  // synchronously outside act(), so assertions right after it would see stale DOM.
  const store = createTestStore()
  store.dispatch(setMenu(menu))
  store.dispatch(setPermissions(permissions))
  if (withUser) {
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Jane Doe', email: 'jane@example.com' }))
  }
  const result = renderWithProviders(
    <SideMenu isMobileOpen={isMobileOpen} onMobileOpenChange={onMobileOpenChange} />,
    { route, store },
  )
  return { ...result, onMobileOpenChange }
}

// SideMenu is the mobile-only nav drawer as of V1.18.0 (the desktop rail it used to also render
// was replaced by widgets/TopNavMenu - see TopNavMenu.test.tsx for that coverage, and
// docs/decisions/top-nav-shell-over-sidebar.md for why).
describe('SideMenu (mobile drawer)', () => {
  it('renders menu items from the store-driven menu only', () => {
    renderSideMenu({ isMobileOpen: true })

    const sheet = within(screen.getByRole('dialog'))
    expect(sheet.getByText('Home Dashboard')).toBeInTheDocument()
    expect(sheet.getByText('Command Center')).toBeInTheDocument()
    // requiredPermission not granted -> item must not render (security rule)
    expect(sheet.queryByText('Enforcement')).not.toBeInTheDocument()
  })

  it('shows items once their permission is granted', () => {
    renderSideMenu({ isMobileOpen: true, permissions: ['enforcement.view'] })
    expect(within(screen.getByRole('dialog')).getByText('Enforcement')).toBeInTheDocument()
  })

  it('auto-expands the group containing the active route', () => {
    renderSideMenu({ route: '/command-center/alerts', isMobileOpen: true })
    expect(within(screen.getByRole('dialog')).getByText('Alerts')).toBeInTheDocument()
  })

  it("lists a group that is also a page with its own page as the group's first row", () => {
    renderSideMenu({
      isMobileOpen: true,
      route: '/command-center/heatmap',
      menu: [
        {
          id: 'command-center',
          labelKey: 'nav.commandCenter',
          route: '/command-center',
          children: [
            {
              id: 'cc-heatmap',
              labelKey: 'nav.commandCenterHeatmap',
              route: '/command-center/heatmap',
            },
          ],
        },
      ],
    })
    const links = within(screen.getByRole('dialog'))
      .getAllByRole('link')
      .map((link) => [link.textContent, link.getAttribute('href')])
    expect(links).toEqual([
      ['Command Center', '/command-center'],
      ['Heatmap', '/command-center/heatmap'],
    ])
  })

  it('shows the user identity, menu, and language switch in the sheet', () => {
    renderSideMenu({ isMobileOpen: true, withUser: true })

    const sheet = within(screen.getByRole('dialog'))
    expect(sheet.getByText('Jane Doe')).toBeInTheDocument()
    expect(sheet.getByText('jane@example.com')).toBeInTheDocument()
    expect(sheet.getByText('Home Dashboard')).toBeInTheDocument()
    expect(sheet.getByRole('button', { name: /log out/i })).toBeInTheDocument()
  })

  it('closes the drawer when a navigation link inside it is clicked', async () => {
    const user = userEvent.setup()
    const { onMobileOpenChange } = renderSideMenu({ isMobileOpen: true })

    const sheet = within(screen.getByRole('dialog'))
    await user.click(sheet.getByText('Home Dashboard'))

    expect(onMobileOpenChange).toHaveBeenCalledWith(false)
  })

  it('logs out from the drawer footer button', async () => {
    const user = userEvent.setup()
    const { store } = renderSideMenu({ isMobileOpen: true, withUser: true })

    const sheet = within(screen.getByRole('dialog'))
    await user.click(sheet.getByRole('button', { name: /log out/i }))

    await waitFor(() => expect(store.getState().user.status).toBe('unauthenticated'))
  })

  it("lists the selected domain's pages under its name and switches domain from the drawer", async () => {
    const user = userEvent.setup()
    renderSideMenu({ menu: DOMAIN_MENU, isMobileOpen: true })

    const sheet = within(screen.getByRole('dialog'))
    expect(sheet.getByText('Monitoring')).toBeInTheDocument()
    expect(sheet.getByText('Home Dashboard')).toBeInTheDocument()
    expect(sheet.queryByText('Violation Queue')).not.toBeInTheDocument()

    await user.click(sheet.getByRole('button', { name: 'Change domain' }))
    const picker = await screen.findByRole('dialog', { name: 'Choose a domain' })
    await user.click(within(picker).getByRole('button', { name: 'Enforcement' }))

    await waitFor(() => {
      expect(screen.getByText('Violation Queue')).toBeInTheDocument()
    })
  })
})
