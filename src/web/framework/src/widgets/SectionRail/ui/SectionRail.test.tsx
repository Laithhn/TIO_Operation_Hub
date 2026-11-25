import { beforeEach, describe, expect, it } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createTestStore, renderWithDataRouter } from '@/test/renderWithProviders'
import { setMenu, type MenuNode } from '@/entities/menu'
import { setPermissions } from '@/entities/permission'
import { SectionRailTopContext } from '../model/topSlot'
import { SectionRail } from './SectionRail'

const MENU: MenuNode[] = [
  { id: 'home', labelKey: 'nav.dashboardHome', route: '/' },
  {
    id: 'command-center',
    labelKey: 'nav.commandCenter',
    submenu: 'sidebar',
    children: [
      {
        id: 'cc-heatmap',
        labelKey: 'nav.commandCenterHeatmap',
        icon: 'map',
        route: '/command-center/heatmap',
      },
      // no icon - falls back to the generic grid icon
      {
        id: 'cc-live-events',
        labelKey: 'nav.commandCenterLiveEvents',
        route: '/command-center/live-events',
      },
      {
        id: 'cc-gated',
        labelKey: 'nav.enforcement',
        route: '/command-center/gated',
        requiredPermission: 'enforcement.view',
      },
      // a group of pages, and an entry with neither route nor pages ("Soon")
      {
        id: 'cc-alerts',
        labelKey: 'nav.commandCenterAlerts',
        icon: 'bell',
        children: [
          { id: 'cc-geo-live', labelKey: 'nav.commandCenterGeoLive', route: '/command-center/geo' },
          { id: 'cc-vms', labelKey: 'nav.commandCenterVms', route: '/command-center/vms' },
        ],
      },
      { id: 'cc-soon', labelKey: 'nav.dashboardExecutive', icon: 'gauge' },
    ],
  },
  // a childless sidebar node (the type allows it) gets no rail either
  { id: 'lonely', labelKey: 'nav.intelligence', route: '/lonely', submenu: 'sidebar' },
  {
    // a plain (bar) group never gets a rail
    id: 'monitoring',
    labelKey: 'nav.monitoring',
    children: [{ id: 'm-health', labelKey: 'nav.monitoringDeviceHealth', route: '/health' }],
  },
]

/** A group that is also a page: its name opens `/command-center/alerts`, its chevron its pages. */
const LINKED_GROUP_MENU: MenuNode[] = [
  // a page with a route keeps the menu from being domain-shaped, as in MENU
  { id: 'home', labelKey: 'nav.dashboardHome', route: '/' },
  {
    id: 'command-center',
    labelKey: 'nav.commandCenter',
    submenu: 'sidebar',
    children: [
      {
        id: 'cc-alerts',
        labelKey: 'nav.commandCenterAlerts',
        icon: 'bell',
        route: '/command-center/alerts',
        children: [
          { id: 'cc-geo-live', labelKey: 'nav.commandCenterGeoLive', route: '/command-center/geo' },
        ],
      },
    ],
  },
]

function renderRail(route: string, top?: (view: string) => string, menu: MenuNode[] = MENU) {
  const store = createTestStore()
  store.dispatch(setMenu(menu))
  store.dispatch(setPermissions([]))
  return renderWithDataRouter(
    <SectionRailTopContext.Provider value={top ?? null}>
      <SectionRail />
    </SectionRailTopContext.Provider>,
    { route, store },
  )
}

describe('SectionRail', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it("lists a sidebar group's permitted pages while one of them is open, marking the current one", () => {
    renderRail('/command-center/live-events')
    const rail = screen.getByRole('navigation', { name: 'Command Center' })
    const links = within(rail).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/command-center/heatmap',
      '/command-center/live-events',
    ])
    expect(links[1]).toHaveAttribute('aria-current', 'page')
    expect(links[0]).not.toHaveAttribute('aria-current')
  })

  it('shows each page as an icon beside its name', () => {
    renderRail('/command-center/live-events')
    const rail = screen.getByRole('navigation', { name: 'Command Center' })
    const [heatmap] = within(rail).getAllByRole('link')
    expect(heatmap).toHaveTextContent('Heatmap')
  })

  it('shows a group with its pages, open while it holds the current page', async () => {
    const user = userEvent.setup()
    renderRail('/command-center/vms')
    const rail = screen.getByRole('navigation', { name: 'Command Center' })
    const group = within(rail).getByRole('button', { name: 'Alerts' })
    expect(group).toHaveAttribute('aria-expanded', 'true')
    expect(within(rail).getByRole('link', { name: 'VMS Streams' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await user.click(group)
    expect(group).toHaveAttribute('aria-expanded', 'false')
    expect(within(rail).queryByRole('link', { name: 'VMS Streams' })).toBeNull()
  })

  it("makes a group that is also a page a link to it, with its own button for the group's pages", async () => {
    const user = userEvent.setup()
    renderRail('/command-center/alerts', undefined, LINKED_GROUP_MENU)
    const rail = screen.getByRole('navigation', { name: 'Command Center' })
    const page = within(rail).getByRole('link', { name: 'Alerts' })
    expect(page).toHaveAttribute('href', '/command-center/alerts')
    expect(page).toHaveAttribute('aria-current', 'page')
    const toggle = within(rail).getByRole('button', { name: 'Show or hide the pages of Alerts' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(within(rail).getByRole('link', { name: 'Geo Live View' })).toBeInTheDocument()

    // the chevron only shows or hides the pages - the current page stays the group's own
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(within(rail).queryByRole('link', { name: 'Geo Live View' })).toBeNull()
    expect(within(rail).getByRole('link', { name: 'Alerts' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it("opens a page-group while one of its pages is current, without marking the group's own page", () => {
    renderRail('/command-center/geo', undefined, LINKED_GROUP_MENU)
    const rail = screen.getByRole('navigation', { name: 'Command Center' })
    expect(within(rail).getByRole('link', { name: 'Alerts' })).not.toHaveAttribute('aria-current')
    expect(
      within(rail).getByRole('button', { name: 'Show or hide the pages of Alerts' }),
    ).toHaveAttribute('aria-expanded', 'true')
    expect(within(rail).getByRole('link', { name: 'Geo Live View' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('marks an entry with no route and no pages as Soon, not a link', () => {
    renderRail('/command-center/heatmap')
    const rail = screen.getByRole('navigation', { name: 'Command Center' })
    expect(
      within(rail).getByText('Executive Overview').closest('[aria-disabled]'),
    ).toHaveTextContent('Soon')
    expect(within(rail).queryByRole('link', { name: /Executive Overview/ })).toBeNull()
  })

  it('filters the entries by the search field, opening groups with a match', async () => {
    const user = userEvent.setup()
    renderRail('/command-center/heatmap')
    await user.type(screen.getByRole('searchbox', { name: 'Search pages' }), 'geo')
    const rail = screen.getByRole('navigation', { name: 'Command Center' })
    expect(
      within(rail)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Geo Live View'])
    await user.clear(screen.getByRole('searchbox', { name: 'Search pages' }))
    await user.type(screen.getByRole('searchbox', { name: 'Search pages' }), 'nothing like it')
    expect(within(rail).getByText('No pages found')).toBeInTheDocument()
  })

  it('collapses to icons and expands again, remembering the choice', async () => {
    const user = userEvent.setup()
    const { unmount } = renderRail('/command-center/live-events')
    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    expect(screen.queryByRole('searchbox')).toBeNull()
    const rail = screen.getByRole('navigation', { name: 'Command Center' })
    expect(within(rail).getByRole('link', { name: 'Live Events' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    unmount()

    // a later visit starts collapsed; the search icon opens the rail on its search field
    renderRail('/command-center/heatmap')
    expect(screen.queryByRole('searchbox')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Search pages' }))
    expect(screen.getByRole('searchbox', { name: 'Search pages' })).toHaveFocus()
  })

  it('opens the collapsed rail over the page while the mouse is over it', async () => {
    const user = userEvent.setup()
    renderRail('/command-center/heatmap')
    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    // the collapsed strip's wrapper - the element that takes the hover
    const rail = screen.getByRole('navigation', { name: 'Command Center' }).parentElement!
      .parentElement!
    // just collapsed under the pointer: no peek until it has left the rail once
    await user.hover(rail)
    expect(screen.queryByRole('searchbox')).toBeNull()
    await user.unhover(rail)
    await user.hover(rail)
    expect(screen.getByRole('searchbox', { name: 'Search pages' })).toBeInTheDocument()
    expect(screen.getAllByRole('navigation', { name: 'Command Center' })).toHaveLength(1)
    await user.unhover(rail)
    expect(screen.queryByRole('searchbox')).toBeNull()
  })

  it("opens the rail on a group from the collapsed group's icon", async () => {
    const user = userEvent.setup()
    renderRail('/command-center/heatmap')
    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    await user.click(screen.getByRole('button', { name: 'Alerts' }))
    expect(screen.getByRole('button', { name: 'Alerts' })).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('link', { name: 'Geo Live View' })).toBeInTheDocument()
  })

  it('renders nothing outside a sidebar group', () => {
    const { container } = renderRail('/health')
    expect(container.querySelector('nav')).toBeNull()
    renderRail('/')
    renderRail('/lonely')
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it("draws the application's slot at its top, per view", async () => {
    const user = userEvent.setup()
    renderRail('/command-center/heatmap', (view) => `top:${view}`)
    expect(screen.getByText('top:open')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Collapse menu' }))
    expect(screen.getByText('top:collapsed')).toBeInTheDocument()
    // the hover peek's copy of the open rail
    expect(screen.getByText('top:peek')).toBeInTheDocument()
  })
})
