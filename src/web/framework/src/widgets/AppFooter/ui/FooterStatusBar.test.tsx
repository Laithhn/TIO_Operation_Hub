import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Bell, Puzzle } from 'lucide-react'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { setCurrentUser } from '@/entities/user'
import { FooterStatusSlotContext } from '../model/footerStatusSlot'
import { AppFooter } from './AppFooter'
import { FooterStatusBar, type FooterStatusItem } from './FooterStatusBar'

const items = (onActivate = vi.fn(), onReset = vi.fn()): FooterStatusItem[] => [
  {
    id: 'services',
    icon: Puzzle,
    label: 'Services',
    value: '2',
    tone: 'critical',
    summary: '2 services are down',
    actions: [{ id: 'reset', label: 'Reset', onSelect: onReset }],
  },
  { id: 'alerts', icon: Bell, label: 'Alerts', summary: 'No alerts', onActivate },
]

describe('FooterStatusBar', () => {
  it('names each cell by its label and summary, and shows its value', () => {
    renderWithProviders(<FooterStatusBar items={items()} label="System status" />)

    const bar = screen.getByRole('list', { name: 'System status' })
    expect(
      within(bar).getByRole('button', { name: 'Services: 2 services are down' }),
    ).toHaveTextContent('2')
    expect(within(bar).getByRole('button', { name: 'Alerts: No alerts' })).toBeInTheDocument()
  })

  it("opens a cell's menu - its summary, then its actions", async () => {
    const user = userEvent.setup()
    const onReset = vi.fn()
    renderWithProviders(<FooterStatusBar items={items(vi.fn(), onReset)} label="System status" />)

    await user.click(screen.getByRole('button', { name: /^Services/ }))
    const menu = await screen.findByRole('menu')
    expect(menu).toHaveTextContent('2 services are down')
    await user.click(within(menu).getByRole('menuitem', { name: 'Reset' }))

    expect(onReset).toHaveBeenCalledOnce()
  })

  it('runs a cell without a menu on click', async () => {
    const user = userEvent.setup()
    const onActivate = vi.fn()
    renderWithProviders(<FooterStatusBar items={items(onActivate)} label="System status" />)

    await user.click(screen.getByRole('button', { name: /^Alerts/ }))

    expect(onActivate).toHaveBeenCalledOnce()
  })

  it('collapses into one button, counting the cells that need attention', () => {
    renderWithProviders(<FooterStatusBar items={items()} label="System status" />)

    expect(screen.getByRole('button', { name: 'System status' })).toHaveTextContent('1')
  })
})

describe('AppFooter status slot', () => {
  const status = <span>status cells</span>

  it('renders the application status cells only while signed in', () => {
    const { unmount } = renderWithProviders(
      <FooterStatusSlotContext.Provider value={status}>
        <AppFooter />
      </FooterStatusSlotContext.Provider>,
    )
    expect(screen.queryByText('status cells')).not.toBeInTheDocument()
    unmount()

    const store = createTestStore()
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Ada', email: 'ada@example.com' }))
    renderWithProviders(
      <FooterStatusSlotContext.Provider value={status}>
        <AppFooter />
      </FooterStatusSlotContext.Provider>,
      { store },
    )
    expect(screen.getByText('status cells')).toBeInTheDocument()
  })
})
