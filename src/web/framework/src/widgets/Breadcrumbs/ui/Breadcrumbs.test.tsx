import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { createTestStore, renderWithDataRouter } from '@/test/renderWithProviders'
import { setMenu } from '@/entities/menu'
import { Breadcrumbs } from './Breadcrumbs'

const MENU = [
  {
    id: 'command-center',
    labelKey: 'nav.commandCenter',
    children: [
      { id: 'cc-heatmap', labelKey: 'nav.commandCenterHeatmap', route: '/command-center/heatmap' },
    ],
  },
  {
    id: 'monitoring',
    labelKey: 'nav.monitoring',
    route: '/monitoring',
    children: [
      { id: 'mon-devices', labelKey: 'nav.dashboardDevices', route: '/monitoring/devices' },
    ],
  },
]

function renderCrumbs(route: string, handle?: unknown) {
  // Seed before render - a post-render dispatch doesn't flush outside act().
  const store = createTestStore()
  store.dispatch(setMenu(MENU))
  return renderWithDataRouter(<Breadcrumbs />, { route, store, handle })
}

describe('Breadcrumbs', () => {
  it('always renders the home link', () => {
    renderCrumbs('/unknown/route')
    expect(screen.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/')
    // no menu match -> just the home crumb
    expect(screen.queryByText('Command Center')).not.toBeInTheDocument()
  })

  it('renders the menu chain for the active route with the leaf as current page', () => {
    renderCrumbs('/command-center/heatmap')

    // group node has no route -> plain text, not a link
    const group = screen.getByText('Command Center')
    expect(group.closest('a')).toBeNull()

    const leaf = screen.getByText('Heatmap')
    expect(leaf).toHaveAttribute('aria-current', 'page')
  })

  it('renders intermediate nodes that have routes as links', () => {
    renderCrumbs('/monitoring/devices')

    expect(screen.getByRole('link', { name: 'Monitoring' })).toHaveAttribute('href', '/monitoring')
    expect(screen.getByText('Device KPIs')).toHaveAttribute('aria-current', 'page')
  })

  it("resolves to the nearest ancestor menu node and appends the route's own crumb label", () => {
    // No menu node for /monitoring/devices/edit itself - falls back to the "Device KPIs"
    // ancestor, then appends the route's static handle.crumb as the current page.
    renderCrumbs('/monitoring/devices/edit', { crumb: () => 'Edit Device' })

    expect(screen.getByRole('link', { name: 'Device KPIs' })).toHaveAttribute(
      'href',
      '/monitoring/devices',
    )
    expect(screen.getByText('Edit Device')).toHaveAttribute('aria-current', 'page')
  })

  it('resolves via handle.menuRoute when the URL nests under an unrelated menu node', () => {
    // A page whose URL happens to nest under /monitoring but conceptually belongs under the
    // Command Center Heatmap leaf - menuRoute overrides resolution instead of falling back to
    // whatever ancestor the URL happens to nest under.
    renderCrumbs('/monitoring/123/heatmap-view', { menuRoute: '/command-center/heatmap' })

    expect(screen.getByText('Heatmap')).toHaveAttribute('aria-current', 'page')
    expect(screen.queryByText('Monitoring')).not.toBeInTheDocument()
  })

  it('inserts handle.parentCrumb between the ancestor chain and the own crumb', () => {
    // Simulates a route reached by drilling into another non-menu page (e.g. a detail page's own
    // sub-route), not directly from a menu node. Both the intermediate crumb and the current
    // crumb come from the one deepest match's handle.
    renderCrumbs('/monitoring/devices/123/history', {
      crumb: () => 'History',
      parentCrumb: () => ({ label: 'Device Details', to: '/monitoring/devices/123' }),
    })

    expect(screen.getByRole('link', { name: 'Monitoring' })).toHaveAttribute('href', '/monitoring')
    expect(screen.getByRole('link', { name: 'Device KPIs' })).toHaveAttribute(
      'href',
      '/monitoring/devices',
    )
    expect(screen.getByRole('link', { name: 'Device Details' })).toHaveAttribute(
      'href',
      '/monitoring/devices/123',
    )
    const leaf = screen.getByText('History')
    expect(leaf).toHaveAttribute('aria-current', 'page')
    expect(leaf.closest('a')).toBeNull()
  })
})
