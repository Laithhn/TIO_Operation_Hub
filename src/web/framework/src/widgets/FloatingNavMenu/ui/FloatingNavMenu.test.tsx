import { describe, expect, it, vi } from 'vitest'
import { act, fireEvent, screen } from '@testing-library/react'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { setMenu } from '@/entities/menu'
import { setPermissions } from '@/entities/permission'
import { toggleMenuStyle } from '@/features/nav-menu-style'
import i18n from '@/shared/i18n'
import { FloatingNavMenu } from './FloatingNavMenu'

const MENU = [
  {
    id: 'dashboard',
    labelKey: 'nav.dashboard',
    icon: 'layout-dashboard',
    requiredPermission: 'dashboard.view',
    children: [{ id: 'dashboard-home', labelKey: 'nav.dashboardHome', route: '/' }],
  },
  {
    id: 'command-center',
    labelKey: 'nav.commandCenter',
    icon: 'radio',
    requiredPermission: 'command-center.view',
    children: [
      { id: 'cc-heatmap', labelKey: 'nav.commandCenterHeatmap', route: '/command-center/heatmap' },
    ],
  },
  {
    id: 'administration',
    labelKey: 'nav.administration',
    icon: 'shield-check',
    requiredPermission: 'administration.view',
    children: [
      { id: 'admin-users', labelKey: 'nav.administrationUsers', route: '/administration/users' },
    ],
  },
]

function renderMenu() {
  const result = renderWithProviders(<FloatingNavMenu />)
  // Grant everything except administration - the menu must render purely from
  // the login API's menu filtered by granted permissions (security rule).
  result.store.dispatch(setMenu(MENU))
  result.store.dispatch(setPermissions(['dashboard.view', 'command-center.view']))
  return result
}

describe('FloatingNavMenu', () => {
  it('opens from the trigger and lists only permitted areas', () => {
    renderMenu()

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))

    expect(screen.getByRole('button', { name: /^dashboard$/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /command center/i })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /administration/i })).not.toBeInTheDocument()
  })

  it('reveals an area’s sub items when the area is clicked', () => {
    renderMenu()

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    fireEvent.click(screen.getByRole('button', { name: /command center/i }))

    expect(screen.getByRole('button', { name: /heatmap/i })).toBeInTheDocument()
  })

  it('closes on Escape and on an outside click', () => {
    renderMenu()
    const trigger = screen.getByRole('button', { name: /toggle navigation/i })

    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(trigger).toHaveAttribute('aria-expanded', 'false')

    fireEvent.click(trigger)
    fireEvent.mouseDown(document.body)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('does not close on a click inside the menu wrapper, and ignores non-Escape keys', () => {
    renderMenu()
    const trigger = screen.getByRole('button', { name: /toggle navigation/i })

    fireEvent.click(trigger)
    fireEvent.mouseDown(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')

    fireEvent.keyDown(document, { key: 'Enter' })
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
  })

  it('closes again when the trigger is clicked while already open', () => {
    renderMenu()
    const trigger = screen.getByRole('button', { name: /toggle navigation/i })

    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(trigger)
    expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })

  it('mirrors every skew/slide transform under RTL', async () => {
    await i18n.changeLanguage('ar')
    try {
      const { container } = renderMenu()
      // Labels render in Arabic once the language changes - address elements structurally
      // (DOM position) rather than by their (now-translated) accessible name.
      const trigger = container.querySelector('nav > button') as HTMLButtonElement
      fireEvent.click(trigger)

      const rows = container.querySelectorAll('nav > div.flex.flex-col > div.flex.items-center')
      const dashboardMainButton = rows[0].querySelector('button') as HTMLButtonElement
      expect(dashboardMainButton.style.transform).toContain('skewX(8deg)')

      const commandCenterMainButton = rows[1].querySelector('button') as HTMLButtonElement
      fireEvent.click(commandCenterMainButton)

      // areaCount=2/subCount=1 means the sub-item's arc placement lands on row 0 regardless of
      // which area is active - see handleAreaClick/selectArea's startRow math.
      const subButton = rows[0].querySelectorAll('button')[1]
      expect(subButton.style.animation).toContain('nav-sub-slide-in-rtl')
    } finally {
      await i18n.changeLanguage('en')
    }
  })

  it('applies the hover style to the trigger, an area button, and a sub-item button', () => {
    renderMenu()
    const trigger = screen.getByRole('button', { name: /toggle navigation/i })

    // The trigger's hover style only shows while closed - once open, isOpen wins the ternary.
    fireEvent.mouseEnter(trigger)
    expect(trigger.style.boxShadow).toContain('0 0 0 3px')
    fireEvent.mouseLeave(trigger)

    fireEvent.click(trigger)
    const dashboardButton = screen.getByRole('button', { name: /^dashboard$/i })
    fireEvent.mouseEnter(dashboardButton)
    expect(dashboardButton.style.background).toBe('var(--floating-nav-surface-hover)')
    fireEvent.mouseLeave(dashboardButton)
    expect(dashboardButton.style.background).toBe('var(--floating-nav-surface)')

    fireEvent.click(screen.getByRole('button', { name: /command center/i }))
    const heatmapButton = screen.getByRole('button', { name: /heatmap/i })
    fireEvent.mouseEnter(heatmapButton)
    expect(heatmapButton.style.background).toBe('var(--floating-nav-surface-hover)')
    fireEvent.mouseLeave(heatmapButton)
    expect(heatmapButton.style.background).toBe('var(--floating-nav-surface)')
  })

  it('navigates directly from a leaf area with no children', () => {
    const menuWithLeaf = [
      ...MENU,
      { id: 'ui-components', labelKey: 'nav.uiComponents', route: '/ui-components' },
    ]
    const result = renderWithProviders(<FloatingNavMenu />)
    result.store.dispatch(setMenu(menuWithLeaf))
    result.store.dispatch(setPermissions(['dashboard.view', 'command-center.view']))

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    fireEvent.click(screen.getByRole('button', { name: 'UI Components' }))

    // Navigating a leaf area closes the whole menu, same as navigating from a sub item.
    expect(screen.getByRole('button', { name: /toggle navigation/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('switches between two open sub-columns (expanded mode) after the exit/enter timers', () => {
    vi.useFakeTimers()
    try {
      renderMenu()
      fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
      fireEvent.click(screen.getByRole('button', { name: /^dashboard$/i }))
      expect(screen.getByRole('button', { name: /home dashboard/i })).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: /command center/i }))
      act(() => {
        vi.advanceTimersByTime(160)
      })

      expect(screen.getByRole('button', { name: /heatmap/i })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('closes immediately on Escape even with a pending sub-column exit timer', () => {
    vi.useFakeTimers()
    try {
      renderMenu()
      const trigger = screen.getByRole('button', { name: /toggle navigation/i })
      fireEvent.click(trigger)
      fireEvent.click(screen.getByRole('button', { name: /^dashboard$/i }))
      // Deselecting starts the 200ms exit timer (subTimerRef) before it fires.
      fireEvent.click(screen.getByRole('button', { name: /^dashboard$/i }))

      fireEvent.keyDown(document, { key: 'Escape' })

      expect(trigger).toHaveAttribute('aria-expanded', 'false')
    } finally {
      vi.useRealTimers()
    }
  })

  it('resets the selected area when the menu style flips (and flips back) while open', () => {
    const result = renderMenu()
    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    fireEvent.click(screen.getByRole('button', { name: /^dashboard$/i }))
    expect(screen.getByRole('button', { name: /home dashboard/i })).toBeInTheDocument()

    // Flip to windowed (the selection resets here) and back to expanded - if the reset didn't
    // fire, the sub-item would still be showing once expanded mode's markup returns.
    act(() => {
      result.store.dispatch(toggleMenuStyle())
    })
    act(() => {
      result.store.dispatch(toggleMenuStyle())
    })

    expect(screen.queryByRole('button', { name: /home dashboard/i })).not.toBeInTheDocument()
  })
})

// 8 areas > the visible window, so the windowed mode's scroll arrows engage.
const WIDE_MENU = Array.from({ length: 8 }, (_, i) => ({
  id: `area-${i}`,
  labelKey: `nav.area${i}`,
  icon: 'radio',
  children: [
    { id: `area-${i}-a`, labelKey: `nav.area${i}A`, route: `/area-${i}/a` },
    { id: `area-${i}-b`, labelKey: `nav.area${i}B`, route: `/area-${i}/b` },
  ],
}))

function renderWindowedMenu() {
  const store = createTestStore()
  store.dispatch(setMenu(WIDE_MENU))
  store.dispatch(setPermissions([]))
  if (store.getState().menuStyle.style !== 'windowed') {
    store.dispatch(toggleMenuStyle())
  }
  return renderWithProviders(<FloatingNavMenu />, { store })
}

describe('FloatingNavMenu (windowed style)', () => {
  it('renders scroll arrows once open and scrolls the main column', () => {
    renderWindowedMenu()

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))

    const down = screen.getByRole('button', { name: /scroll menu down/i })
    fireEvent.click(down)
    expect(screen.getByRole('button', { name: /scroll menu up/i })).toBeInTheDocument()
  })

  it('opens a sub column with its own scroll arrows and navigates from it', () => {
    renderWindowedMenu()

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    fireEvent.click(screen.getByRole('button', { name: 'nav.area1' }))

    const subItem = screen.getByRole('button', { name: 'nav.area1A' })
    fireEvent.click(subItem)

    // navigating closes the whole menu again
    expect(screen.getByRole('button', { name: /toggle navigation/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })

  it('collapses the open area when it is clicked a second time', () => {
    renderWindowedMenu()

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    const area = screen.getByRole('button', { name: 'nav.area1' })
    fireEvent.click(area)
    expect(screen.getByRole('button', { name: 'nav.area1A' })).toBeInTheDocument()

    fireEvent.click(area)
    // sub column is inert/hidden once no area is active
    expect(screen.getByRole('button', { name: /scroll submenu up/i })).not.toBeVisible()
  })

  it('scrolls back up with the main-column up arrow', () => {
    renderWindowedMenu()
    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    fireEvent.click(screen.getByRole('button', { name: /scroll menu down/i }))

    fireEvent.click(screen.getByRole('button', { name: /^scroll menu up/i }))

    expect(screen.getByRole('button', { name: 'nav.area0' })).toBeInTheDocument()
  })

  it('scrolls the sub-column with its own up/down arrows', () => {
    // area-0's two children fit the window (VISIBLE=3), so a wider sub-menu is needed to engage
    // the sub scroll arrows.
    const store = createTestStore()
    store.dispatch(
      setMenu([
        {
          id: 'area-0',
          labelKey: 'nav.area0',
          icon: 'radio',
          children: Array.from({ length: 5 }, (_, i) => ({
            id: `area-0-${i}`,
            labelKey: `nav.area0Item${i}`,
            route: `/area-0/${i}`,
          })),
        },
      ]),
    )
    store.dispatch(setPermissions([]))
    if (store.getState().menuStyle.style !== 'windowed') store.dispatch(toggleMenuStyle())
    renderWithProviders(<FloatingNavMenu />, { store })

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    fireEvent.click(screen.getByRole('button', { name: 'nav.area0' }))
    fireEvent.click(screen.getByRole('button', { name: /^scroll submenu down/i }))
    expect(screen.getByRole('button', { name: 'nav.area0Item3' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^scroll submenu up/i }))
    expect(screen.getByRole('button', { name: 'nav.area0Item0' })).toBeInTheDocument()
  })

  it('routes wheel scrolling to the hovered column', () => {
    const { container } = renderWindowedMenu()
    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    fireEvent.click(screen.getByRole('button', { name: 'nav.area1' }))

    // menuRef is the windowed-mode container (className="flex flex-col") wrapping the arrows and
    // the clipped viewport - the element the component itself attaches the wheel listener to.
    const menuContainer = container.querySelector('.flex.flex-col')!

    // Hovering a sub-item button routes subsequent wheel events to the sub column.
    fireEvent.mouseEnter(screen.getByRole('button', { name: 'nav.area1A' }))
    fireEvent.wheel(menuContainer, { deltaY: 1 })
    fireEvent.wheel(menuContainer, { deltaY: -1 })

    // Hovering back to the main column and scrolling moves the main window instead.
    fireEvent.mouseLeave(screen.getByRole('button', { name: 'nav.area1A' }))
    fireEvent.wheel(menuContainer, { deltaY: 1 })
    expect(screen.getByRole('button', { name: /scroll menu up/i })).toBeInTheDocument()
  })
})

describe('FloatingNavMenu (expanded style)', () => {
  it('navigates from an expanded-mode sub-item and marks the active route', () => {
    const store = createTestStore()
    store.dispatch(setMenu(MENU))
    store.dispatch(setPermissions(['dashboard.view', 'command-center.view']))
    renderWithProviders(<FloatingNavMenu />, { store, route: '/command-center/heatmap' })

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }))
    fireEvent.click(screen.getByRole('button', { name: /command center/i }))

    const heatmapButton = screen.getByRole('button', { name: /heatmap/i })
    // subActive's font-weight lives on the label <span> inside the button, not the button itself.
    expect(heatmapButton.querySelector('span')!.style.fontWeight).toBe('600')

    fireEvent.click(heatmapButton)
    expect(screen.getByRole('button', { name: /toggle navigation/i })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})
