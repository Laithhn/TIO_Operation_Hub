import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithDataRouter } from '@/test/renderWithProviders'
import type { MenuNode } from '@/entities/menu'
import { TopNavMore } from './TopNavMore'

const AREAS: MenuNode[] = [
  { id: 'leaf', labelKey: 'nav.enforcementClaims', route: '/claims' },
  // route-less, child-less (the type allows it) - a disabled entry, not a link
  { id: 'inert', labelKey: 'nav.monitoring' },
  {
    // a group with a submenu bar in the header - its pages in a submenu here
    id: 'group',
    labelKey: 'nav.commandCenter',
    children: [
      { id: 'heatmap', labelKey: 'nav.commandCenterHeatmap', route: '/command-center/heatmap' },
      {
        id: 'alerts',
        labelKey: 'nav.commandCenterAlerts',
        children: [
          {
            id: 'live-events',
            labelKey: 'nav.commandCenterLiveEvents',
            route: '/command-center/live-events',
          },
        ],
      },
      { id: 'no-route', labelKey: 'nav.dashboardExecutive' },
    ],
  },
]

function renderMore(activeAreaId: string | null = null) {
  renderWithDataRouter(
    <TopNavMore areas={AREAS} activeAreaId={activeAreaId} onPointerEnter={() => {}} />,
    { route: '/' },
  )
  return userEvent.click(screen.getByTestId('top-nav-more'))
}

describe('TopNavMore', () => {
  it('links a leaf page and disables a page with nowhere to go', async () => {
    await renderMore()
    expect(await screen.findByRole('menuitem', { name: 'Claims / Appeals' })).toHaveAttribute(
      'href',
      '/claims',
    )
    expect(screen.getByRole('menuitem', { name: 'Monitoring' })).toHaveAttribute('data-disabled')
  })

  it("lists a group's pages in a submenu", async () => {
    await renderMore('group')
    const trigger = await screen.findByRole('menuitem', { name: 'Command Center' })
    expect(trigger.className).toContain('bg-accent')
    await userEvent.click(trigger)
    expect(await screen.findByRole('menuitem', { name: 'Heatmap' })).toHaveAttribute(
      'href',
      '/command-center/heatmap',
    )
    // a nested group links to its first page; a route-less page is disabled
    expect(screen.getByRole('menuitem', { name: 'Alerts' })).toHaveAttribute(
      'href',
      '/command-center/live-events',
    )
    expect(screen.getByRole('menuitem', { name: 'Executive Overview' })).toHaveAttribute(
      'data-disabled',
    )
  })

  it('is underlined while the current page is one of its pages', () => {
    renderWithDataRouter(
      <TopNavMore areas={AREAS} activeAreaId="leaf" onPointerEnter={() => {}} />,
      { route: '/' },
    )
    expect(screen.getByTestId('top-nav-more').className).toContain('after:bg-')
  })
})
