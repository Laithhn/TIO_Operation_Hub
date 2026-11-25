import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { setMenu, type MenuNode } from '@/entities/menu'
import { setPermissions } from '@/entities/permission'
import { isMenuNodePermitted, useVisibleMenu } from './useVisibleMenu'

const MENU: MenuNode[] = [
  { id: 'home', labelKey: 'nav.dashboardHome', route: '/' },
  {
    id: 'gated',
    labelKey: 'nav.enforcement',
    route: '/enforcement',
    requiredPermission: 'enforcement.view',
  },
]

function Probe() {
  const items = useVisibleMenu()
  return <span data-testid="ids">{items.map((item) => item.id).join(',')}</span>
}

function renderProbe(menu: MenuNode[], permissions: string[]) {
  const store = createTestStore()
  store.dispatch(setMenu(menu))
  store.dispatch(setPermissions(permissions))
  return renderWithProviders(<Probe />, { store })
}

describe('isMenuNodePermitted', () => {
  it('is always true for a node with no requiredPermission', () => {
    expect(isMenuNodePermitted({ id: 'a', labelKey: 'x' }, [])).toBe(true)
  })

  it('checks the granted list for a gated node', () => {
    const node: MenuNode = { id: 'a', labelKey: 'x', requiredPermission: 'a.view' }
    expect(isMenuNodePermitted(node, [])).toBe(false)
    expect(isMenuNodePermitted(node, ['a.view'])).toBe(true)
  })
})

describe('useVisibleMenu', () => {
  it('excludes a node whose required permission is not granted', () => {
    renderProbe(MENU, [])
    expect(screen.getByTestId('ids')).toHaveTextContent('home')
  })

  it('includes a node once its permission is granted', () => {
    renderProbe(MENU, ['enforcement.view'])
    expect(screen.getByTestId('ids')).toHaveTextContent('home,gated')
  })
})
