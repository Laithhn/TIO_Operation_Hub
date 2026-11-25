import { describe, expect, it } from 'vitest'
import { fireEvent, screen } from '@testing-library/react'
import { useLocation } from 'react-router'
import { createTestStore, renderWithDataRouter } from '@/test/renderWithProviders'
import { setMenu, type MenuNode } from '@/entities/menu'
import { setPermissions } from '@/entities/permission'
import { useSelectedDomain } from './useSelectedDomain'

const MENU: MenuNode[] = [
  {
    id: 'monitoring',
    labelKey: 'nav.monitoring',
    children: [
      { id: 'm-home', labelKey: 'nav.dashboardHome', route: '/' },
      { id: 'm-health', labelKey: 'nav.monitoringDeviceHealth', route: '/health' },
    ],
  },
  {
    id: 'enforcement',
    labelKey: 'nav.enforcement',
    children: [
      // gated, so the first page it can navigate to is the second one
      {
        id: 'e-gated',
        labelKey: 'nav.enforcement',
        route: '/gated',
        requiredPermission: 'x.view',
      },
      { id: 'e-queue', labelKey: 'nav.enforcementViolationQueue', route: '/queue' },
      { id: 'e-home', labelKey: 'nav.dashboardHome', route: '/' },
    ],
  },
  // a group with no routed page at all - picking it navigates nowhere
  {
    id: 'empty',
    labelKey: 'nav.commandCenter',
    children: [{ id: 'x-inert', labelKey: 'nav.intelligence' }],
  },
  { id: 'locked', labelKey: 'nav.intelligence', locked: true },
]

const PICKS = ['locked', 'nope', 'enforcement', 'empty']

/** Renders the hook's state as text, with a button per id that calls selectDomain. */
function Probe() {
  const { domains, domain, selectDomain } = useSelectedDomain()
  const { pathname } = useLocation()
  return (
    <>
      <span data-testid="pathname">{pathname}</span>
      <span data-testid="domain">{domain?.id}</span>
      <span data-testid="domains">{domains.map((candidate) => candidate.id).join(',')}</span>
      {PICKS.map((id) => (
        <button key={id} type="button" onClick={() => selectDomain(id)}>
          {id}
        </button>
      ))}
    </>
  )
}

function renderHookAt(route: string) {
  const store = createTestStore()
  store.dispatch(setMenu(MENU))
  store.dispatch(setPermissions([]))
  renderWithDataRouter(<Probe />, { route, store })
  return store
}

const pick = (id: string) => fireEvent.click(screen.getByRole('button', { name: id }))

describe('useSelectedDomain', () => {
  it('offers every domain, locked ones included, and shows the first open one', () => {
    renderHookAt('/health')
    expect(screen.getByTestId('domains')).toHaveTextContent('monitoring,enforcement,empty,locked')
    expect(screen.getByTestId('domain')).toHaveTextContent('monitoring')
  })

  it('ignores a locked or unknown domain', () => {
    const store = renderHookAt('/health')
    pick('locked')
    pick('nope')
    expect(store.getState().navDomain.selectedDomainId).toBeNull()
    expect(screen.getByTestId('pathname')).toHaveTextContent('/health')
  })

  it("stays on the current page when it's also in the picked domain", () => {
    renderHookAt('/')
    pick('enforcement')
    expect(screen.getByTestId('domain')).toHaveTextContent('enforcement')
    expect(screen.getByTestId('pathname')).toHaveTextContent('/')
  })

  it("navigates to the picked domain's first permitted page, or nowhere if it has none", () => {
    renderHookAt('/health')
    pick('enforcement')
    expect(screen.getByTestId('pathname')).toHaveTextContent('/queue')
    pick('empty')
    expect(screen.getByTestId('pathname')).toHaveTextContent('/queue')
  })
})
