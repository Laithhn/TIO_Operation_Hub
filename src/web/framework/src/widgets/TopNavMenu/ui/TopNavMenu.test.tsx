import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router'
import { createTestStore, renderWithDataRouter } from '@/test/renderWithProviders'
import { setMenu, type MenuNode } from '@/entities/menu'
import { setPermissions } from '@/entities/permission'
import { floatNavAt } from '@/features/nav-dock'
import { setSelectedDomain, startSignInWelcome } from '@/features/visible-menu'
import { TopNavMenu } from './TopNavMenu'

const MENU: MenuNode[] = [
  { id: 'home', labelKey: 'nav.dashboardHome', route: '/' },
  {
    id: 'command-center',
    labelKey: 'nav.commandCenter',
    children: [
      { id: 'cc-heatmap', labelKey: 'nav.commandCenterHeatmap', route: '/command-center/heatmap' },
      // route-less, child-less submenu leaf (shouldn't occur from a real menu, but the type
      // allows it) - renders as inert text, not a link or a dropdown trigger.
      { id: 'cc-inert', labelKey: 'nav.intelligence' },
      {
        // depth-2 group: a submenu item with its own children renders as a DropdownMenu trigger
        // instead of a third nav row - see docs/decisions/top-nav-shell-over-sidebar.md.
        id: 'cc-alerts-group',
        labelKey: 'nav.commandCenterAlerts',
        children: [
          {
            id: 'cc-live-events',
            labelKey: 'nav.commandCenterLiveEvents',
            route: '/command-center/live-events',
          },
          // route-less grandchild - renders as a disabled dropdown item, not a link.
          { id: 'cc-live-events-inert', labelKey: 'nav.dashboardExecutive' },
        ],
      },
    ],
  },
  // route-less, child-less top-level area (shouldn't occur from a real menu, but the type
  // allows it) - renders as inert text, not a button or a link.
  { id: 'inert', labelKey: 'nav.monitoring' },
  {
    id: 'gated',
    labelKey: 'nav.enforcement',
    route: '/enforcement',
    requiredPermission: 'enforcement.view',
  },
]

function LocationProbe() {
  const { pathname } = useLocation()
  return <span data-testid="pathname">{pathname}</span>
}

function renderTopNav({
  menu = MENU,
  permissions = [] as string[],
  route = '/',
  floating = false,
}: {
  menu?: MenuNode[]
  permissions?: string[]
  route?: string
  floating?: boolean
} = {}) {
  const store = createTestStore()
  store.dispatch(setMenu(menu))
  store.dispatch(setPermissions(permissions))
  if (floating) store.dispatch(floatNavAt({ x: 0.5, y: 0.5 }))
  const result = renderWithDataRouter(
    <>
      <TopNavMenu />
      <LocationProbe />
    </>,
    { route, store },
  )
  return { ...result, store }
}

// Two domains (depth-0 route-less groups with children - see isDomainMenu), each with its own pages.
const DOMAIN_MENU: MenuNode[] = [
  {
    id: 'dom-monitoring',
    labelKey: 'nav.monitoring',
    icon: 'cctv',
    // any fixture label works as the description's i18n key
    descriptionKey: 'nav.dashboardExecutive',
    children: [
      { id: 'm-home', labelKey: 'nav.dashboardHome', route: '/' },
      { id: 'm-health', labelKey: 'nav.monitoringDeviceHealth', route: '/monitoring/health' },
    ],
  },
  {
    id: 'dom-enforcement',
    labelKey: 'nav.enforcement',
    children: [
      { id: 'e-queue', labelKey: 'nav.enforcementViolationQueue', route: '/enforcement/queue' },
    ],
  },
]

/** A pointer event carrying coordinates (jsdom has no PointerEvent constructor). */
function pointer(type: string, clientX: number, clientY: number): Event {
  return new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX, clientY })
}

describe('TopNavMenu', () => {
  it('renders a routed leaf area as a link and a route-less area as a button', () => {
    renderTopNav()

    expect(screen.getByRole('link', { name: 'Home Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Command Center' })).toBeInTheDocument()
  })

  it('hides an area whose required permission is not granted', () => {
    renderTopNav()
    expect(screen.queryByRole('link', { name: 'Enforcement' })).not.toBeInTheDocument()
  })

  it('shows a gated area once its permission is granted', () => {
    renderTopNav({ permissions: ['enforcement.view'] })
    expect(screen.getByRole('link', { name: 'Enforcement' })).toBeInTheDocument()
  })

  it('opens a route-less area submenu on click', async () => {
    const user = userEvent.setup()
    renderTopNav()

    expect(screen.queryByRole('link', { name: 'Heatmap' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Command Center' }))
    expect(screen.getByRole('link', { name: 'Heatmap' })).toBeInTheDocument()
  })

  it('opens a depth-2 dropdown from a submenu item with children', async () => {
    const user = userEvent.setup()
    renderTopNav()

    await user.click(screen.getByRole('button', { name: 'Command Center' }))
    await user.click(screen.getByRole('button', { name: 'Alerts' }))

    expect(await screen.findByRole('menuitem', { name: 'Live Events' })).toBeInTheDocument()
    // a route-less grandchild renders as a disabled item, not a link
    expect(screen.getByRole('menuitem', { name: 'Executive Overview' })).toHaveAttribute(
      'data-disabled',
    )
  })

  it('renders a route-less, child-less area as inert text, not a control', () => {
    renderTopNav()

    const inert = screen.getByText('Monitoring')
    expect(inert.tagName).toBe('SPAN')
    expect(screen.queryByRole('button', { name: 'Monitoring' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Monitoring' })).not.toBeInTheDocument()
  })

  it('renders a route-less, child-less submenu item as inert text', async () => {
    const user = userEvent.setup()
    renderTopNav()

    await user.click(screen.getByRole('button', { name: 'Command Center' }))

    const inert = screen.getByText('Intelligence')
    expect(inert.tagName).toBe('SPAN')
    expect(screen.queryByRole('link', { name: 'Intelligence' })).not.toBeInTheDocument()
  })

  it('closes the submenu on Escape', async () => {
    const user = userEvent.setup()
    renderTopNav()

    await user.click(screen.getByRole('button', { name: 'Command Center' }))
    expect(screen.getByRole('link', { name: 'Heatmap' })).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('link', { name: 'Heatmap' })).not.toBeInTheDocument()
  })

  it('closes the submenu on an outside click', async () => {
    const user = userEvent.setup()
    renderTopNav()

    await user.click(screen.getByRole('button', { name: 'Command Center' }))
    expect(screen.getByRole('link', { name: 'Heatmap' })).toBeInTheDocument()

    await user.click(document.body)
    expect(screen.queryByRole('link', { name: 'Heatmap' })).not.toBeInTheDocument()
  })

  it('navigates and closes the submenu when a submenu leaf is clicked', async () => {
    const user = userEvent.setup()
    renderTopNav()

    await user.click(screen.getByRole('button', { name: 'Command Center' }))
    await user.click(screen.getByRole('link', { name: 'Heatmap' }))

    expect(screen.getByTestId('pathname')).toHaveTextContent('/command-center/heatmap')
    expect(screen.queryByRole('link', { name: 'Heatmap' })).not.toBeInTheDocument()
  })

  it('highlights the area containing the active route (prefix-matched)', () => {
    renderTopNav({ route: '/command-center/heatmap' })
    expect(screen.getByRole('button', { name: 'Command Center' })).toHaveClass(
      'after:bg-[var(--top-nav-active-indicator)]',
    )
  })

  it('renders the centre logo as a plain mark, not a control, for a non-domain menu', () => {
    renderTopNav()
    expect(screen.queryByRole('button', { name: 'Choose domain' })).not.toBeInTheDocument()
  })

  it('shows the pages of the domain containing the current route', () => {
    renderTopNav({ menu: DOMAIN_MENU, route: '/enforcement/queue' })

    expect(screen.getByRole('link', { name: 'Violation Queue' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Device Health' })).not.toBeInTheDocument()
  })

  it('opens the domain picker from the logo and switches domain, navigating into it', async () => {
    const user = userEvent.setup()
    renderTopNav({ menu: DOMAIN_MENU })
    expect(screen.getByRole('link', { name: 'Device Health' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Choose domain' }))
    const picker = await screen.findByRole('dialog', { name: 'Choose a domain' })
    expect(within(picker).getByRole('button', { name: 'Monitoring' })).toHaveAttribute(
      'aria-current',
      'true',
    )

    await user.click(within(picker).getByRole('button', { name: 'Enforcement' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('pathname')).toHaveTextContent('/enforcement/queue')
    expect(screen.getByRole('link', { name: 'Violation Queue' })).toBeInTheDocument()
  })

  it('shows a locked domain in the picker but never selects it, even when it was the pick', async () => {
    const user = userEvent.setup()
    const locked: MenuNode = { id: 'dom-locked', labelKey: 'nav.intelligence', locked: true }
    const { store } = renderTopNav({ menu: [...DOMAIN_MENU, locked] })
    act(() => {
      store.dispatch(setSelectedDomain('dom-locked'))
    })
    // the stored pick is locked, so the first open domain's pages still show
    expect(screen.getByRole('link', { name: 'Device Health' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Choose domain' }))
    const picker = await screen.findByRole('dialog', { name: 'Choose a domain' })
    const lockedNode = within(picker).getByRole('button', { name: 'Intelligence' })
    expect(lockedNode).toHaveAttribute('aria-disabled', 'true')
    await user.click(lockedNode)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByTestId('pathname')).toHaveTextContent('/')
  })

  it('describes a hovered domain and lists its pages, then the open one again', async () => {
    // Radix sets `pointer-events: none` on <body> behind an open dialog, and unhover moves the
    // pointer there - skip user-event's pointer-events check for this test.
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    renderTopNav({ menu: DOMAIN_MENU })

    await user.click(screen.getByRole('button', { name: 'Choose domain' }))
    const picker = await screen.findByRole('dialog', { name: 'Choose a domain' })
    const node = within(picker).getByRole('button', { name: 'Monitoring' })
    await user.hover(node)

    const card = within(picker).getByRole('status')
    expect(node).toHaveAttribute('aria-describedby', card.id)
    expect(within(card).getByText('Executive Overview')).toBeInTheDocument()
    expect(within(card).getByText('Device Health')).toBeInTheDocument()

    const other = within(picker).getByRole('button', { name: 'Enforcement' })
    await user.hover(other)
    expect(within(picker).getByRole('status')).not.toHaveTextContent('Device Health')
    // left, the panel goes back to the open domain (Monitoring, which holds `/`)
    await user.unhover(other)
    expect(within(picker).getByRole('status')).toHaveTextContent('Device Health')
  })

  it('opens the domain picker after a fresh sign-in, then lets the application open over it', async () => {
    const store = createTestStore()
    store.dispatch(setMenu(DOMAIN_MENU))
    store.dispatch(startSignInWelcome())
    renderWithDataRouter(<TopNavMenu />, { store })
    expect(await screen.findByRole('dialog', { name: 'Choose a domain' })).toBeInTheDocument()
    expect(store.getState().navDomain.signInWelcome).toBe('ready')
  })

  it('opens no domain picker without a sign-in, or for a menu without domains', () => {
    const { store } = renderTopNav({ menu: DOMAIN_MENU })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    act(() => {
      store.dispatch(setMenu(MENU))
      store.dispatch(startSignInWelcome())
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(store.getState().navDomain.signInWelcome).toBe('ready')
  })

  it('closes the domain picker from its centre logo without switching', async () => {
    const user = userEvent.setup()
    renderTopNav({ menu: DOMAIN_MENU })

    await user.click(screen.getByRole('button', { name: 'Choose domain' }))
    await user.click(await screen.findByRole('button', { name: 'Close domain picker' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByTestId('pathname')).toHaveTextContent('/')
  })

  it('renders the pages with icons on a floating bar, and collapses them to just the logo', async () => {
    const user = userEvent.setup()
    const { store } = renderTopNav({ floating: true })

    const bar = screen.getByTestId('top-nav-floating-bar')
    expect(within(bar).getByRole('link', { name: 'Home Dashboard' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Home Dashboard' })).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Hide page names' }))
    expect(store.getState().navDock.dock).toMatchObject({ mode: 'floating', collapsed: true })
    expect(screen.queryByTestId('top-nav-floating-bar')).not.toBeInTheDocument()
    expect(screen.getByTestId('top-nav-logo')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show page names' }))
    expect(screen.getByTestId('top-nav-floating-bar')).toBeInTheDocument()
  })

  it('switches the floating pages between a row and a column from the layout button', async () => {
    const user = userEvent.setup()
    const { store } = renderTopNav({ floating: true })
    const bar = screen.getByTestId('top-nav-floating-bar')
    expect(bar).not.toHaveClass('flex-col')

    await user.click(screen.getByRole('button', { name: 'Show pages in a column' }))
    expect(store.getState().navDock.dock).toMatchObject({ mode: 'floating', vertical: true })
    expect(screen.getByTestId('top-nav-floating-bar')).toHaveClass('flex-col')
    // floatNavAt({ y: 0.5 }) - the lower half, so the column stacks above the logo
    expect(screen.getByTestId('top-nav-floating').lastElementChild).toBe(
      screen.getByTestId('top-nav-logo'),
    )

    await user.click(screen.getByRole('button', { name: 'Show pages in a row' }))
    expect(store.getState().navDock.dock).toMatchObject({ vertical: false })
    expect(screen.getByTestId('top-nav-floating-bar')).not.toHaveClass('flex-col')
  })

  it('puts the logo on the side of the screen it was dropped on', () => {
    renderTopNav({ floating: true })
    // floatNavAt({ x: 0.5 }) - the right half, so the logo is the cluster's last element
    const cluster = screen.getByTestId('top-nav-floating')
    expect(cluster.lastElementChild).toBe(screen.getByTestId('top-nav-logo'))
  })

  it('drags the whole cluster out of the header by its logo, and back', () => {
    const { store } = renderTopNav()
    const logo = screen.getByTestId('top-nav-logo')

    // jsdom lays nothing out: the header rect is all zeros, so any y > 0 is "off the header".
    act(() => {
      logo.dispatchEvent(pointer('pointerdown', 10, 10))
      window.dispatchEvent(pointer('pointermove', 60, 200))
    })
    const bar = screen.getByTestId('top-nav-floating-bar')
    expect(within(bar).getByRole('link', { name: 'Home Dashboard' })).toBeInTheDocument()
    act(() => {
      window.dispatchEvent(pointer('pointerup', 60, 200))
    })
    expect(store.getState().navDock.dock).toMatchObject({ mode: 'floating' })

    act(() => {
      screen.getByTestId('top-nav-logo').dispatchEvent(pointer('pointerdown', 60, 200))
      window.dispatchEvent(pointer('pointermove', 60, 100))
      window.dispatchEvent(pointer('pointerup', 60, 0))
    })
    expect(store.getState().navDock.dock).toEqual({ mode: 'header' })
    expect(screen.queryByTestId('top-nav-floating-bar')).not.toBeInTheDocument()
  })

  it('does not open the domain picker from the click that ends a logo drag', () => {
    renderTopNav({ menu: DOMAIN_MENU })
    const logo = screen.getByRole('button', { name: 'Choose domain' })

    act(() => {
      logo.dispatchEvent(pointer('pointerdown', 10, 10))
      window.dispatchEvent(pointer('pointermove', 60, 200))
      window.dispatchEvent(pointer('pointerup', 60, 200))
    })
    act(() => {
      screen.getByRole('button', { name: 'Choose domain' }).click()
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps a press without movement a plain click', async () => {
    const user = userEvent.setup()
    renderTopNav({ route: '/elsewhere' })

    await user.click(screen.getByRole('link', { name: 'Home Dashboard' }))

    expect(screen.getByTestId('pathname')).toHaveTextContent('/')
  })

  it('ignores a small wobble, a right-button press and a cancelled drag', () => {
    const { store } = renderTopNav()
    const logo = screen.getByTestId('top-nav-logo')

    act(() => {
      logo.dispatchEvent(pointer('pointerdown', 10, 10))
      window.dispatchEvent(pointer('pointermove', 12, 12))
      window.dispatchEvent(pointer('pointerup', 12, 12))
    })
    act(() => {
      logo.dispatchEvent(
        new MouseEvent('pointerdown', { bubbles: true, button: 2, clientX: 10, clientY: 10 }),
      )
      window.dispatchEvent(pointer('pointermove', 80, 300))
    })
    expect(screen.queryByTestId('top-nav-floating-bar')).not.toBeInTheDocument()

    act(() => {
      logo.dispatchEvent(pointer('pointerdown', 10, 10))
      window.dispatchEvent(pointer('pointermove', 80, 300))
    })
    expect(screen.getByTestId('top-nav-floating-bar')).toBeInTheDocument()
    act(() => {
      window.dispatchEvent(pointer('pointercancel', 80, 300))
    })
    expect(screen.queryByTestId('top-nav-floating-bar')).not.toBeInTheDocument()
    expect(store.getState().navDock.dock).toEqual({ mode: 'header' })
  })
})

describe("TopNavMenu - a submenu: 'sidebar' group", () => {
  const SIDEBAR_MENU: MenuNode[] = [
    { id: 'home', labelKey: 'nav.dashboardHome', route: '/' },
    {
      id: 'command-center',
      labelKey: 'nav.commandCenter',
      icon: 'map',
      submenu: 'sidebar',
      children: [
        {
          id: 'cc-heatmap',
          labelKey: 'nav.commandCenterHeatmap',
          route: '/command-center/heatmap',
        },
      ],
    },
  ]

  it('links to its first page and opens no submenu bar (SectionRail lists its pages)', async () => {
    const user = userEvent.setup()
    renderTopNav({ menu: SIDEBAR_MENU })
    const link = screen.getByRole('link', { name: 'Command Center' })
    expect(link).toHaveAttribute('href', '/command-center/heatmap')
    await user.hover(link)
    expect(screen.queryByRole('link', { name: 'Heatmap' })).not.toBeInTheDocument()
    await user.click(link)
    expect(screen.getByTestId('pathname')).toHaveTextContent('/command-center/heatmap')
  })

  it('links to its first page from the floating bar too', () => {
    renderTopNav({ menu: SIDEBAR_MENU, route: '/command-center/heatmap', floating: true })
    const bar = screen.getByTestId('top-nav-floating-bar')
    expect(within(bar).getByRole('link', { name: 'Command Center' })).toHaveAttribute(
      'href',
      '/command-center/heatmap',
    )
  })
})

describe('TopNavMenu - pages that do not fit the header', () => {
  const OVERFLOW_MENU: MenuNode[] = [
    { id: 'p1', labelKey: 'nav.enforcementViolationQueue', route: '/p1' },
    { id: 'p2', labelKey: 'nav.enforcementEvidenceReview', route: '/p2' },
    { id: 'p3', labelKey: 'nav.enforcementAdjudication', route: '/p3' },
    { id: 'p4', labelKey: 'nav.enforcementClaims', route: '/p4' },
    { id: 'p5', labelKey: 'nav.enforcementReports', route: '/p5' },
    {
      id: 'p6',
      labelKey: 'nav.commandCenter',
      submenu: 'sidebar',
      children: [{ id: 'p6-heatmap', labelKey: 'nav.commandCenterHeatmap', route: '/p6/heatmap' }],
    },
  ]

  afterEach(() => {
    vi.restoreAllMocks()
  })

  /** A 1200px header and 150px-wide labels: 600 - 2 x 12 gap - 192 reserved = 384px a side, so
   * two pages before the logo, one and "More" after it (450px for two and "More"). */
  function renderInHeader(route = '/p1') {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      let width = 0
      if (this.tagName === 'HEADER') width = 1200
      else if (this.hasAttribute('data-nav-measure')) width = 150
      return { width, height: 0, top: 0, left: 0, right: width, bottom: 0, x: 0, y: 0 } as DOMRect
    })
    const store = createTestStore()
    store.dispatch(setMenu(OVERFLOW_MENU))
    return renderWithDataRouter(
      <header>
        <TopNavMenu />
      </header>,
      { route, store },
    )
  }

  it('keeps the first pages in the header and lists the rest under "More"', async () => {
    renderInHeader()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    expect(within(nav).getByRole('link', { name: 'Adjudication' })).toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: 'Claims / Appeals' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByTestId('top-nav-more'))
    expect(await screen.findByRole('menuitem', { name: 'Violation Reports' })).toHaveAttribute(
      'href',
      '/p5',
    )
    // a sidebar group links to its first page
    expect(screen.getByRole('menuitem', { name: 'Command Center' })).toHaveAttribute(
      'href',
      '/p6/heatmap',
    )
  })

  it('underlines "More" while the current page is one of its pages', () => {
    renderInHeader('/p6/heatmap')
    expect(screen.getByTestId('top-nav-more').className).toContain('after:bg-')
  })

  it('shows every page when the header is not laid out', () => {
    const store = createTestStore()
    store.dispatch(setMenu(OVERFLOW_MENU))
    renderWithDataRouter(<TopNavMenu />, { route: '/p1', store })
    expect(screen.queryByTestId('top-nav-more')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Violation Reports' })).toBeInTheDocument()
  })
})
