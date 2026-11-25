import { describe, expect, it, vi } from 'vitest'
import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { MenuNode } from '@/entities/menu'
import { renderWithDataRouter } from '@/test/renderWithProviders'
import { DomainStatusContext, type DomainStatus } from '../model/domainStatus'
import { DomainPicker } from './DomainPicker'

const pages = (prefix: string): MenuNode[] =>
  Array.from({ length: 8 }, (_, index) => ({
    id: `${prefix}-${index}`,
    labelKey: 'nav.dashboardHome',
    route: `/${prefix}/${index}`,
  }))

// Four domains sit at the top, right, bottom and left of the ring (clockwise from the top).
const DOMAINS: MenuNode[] = [
  {
    id: 'monitoring',
    labelKey: 'nav.monitoring',
    icon: 'cctv',
    descriptionKey: 'nav.monitoringDeviceHealth',
    children: pages('m'),
  },
  { id: 'enforcement', labelKey: 'nav.enforcement', children: pages('e') },
  { id: 'intelligence', labelKey: 'nav.intelligence', locked: true },
  { id: 'command-center', labelKey: 'nav.commandCenter', children: pages('c') },
]

function renderPicker() {
  const onSelect = vi.fn()
  const onOpenChange = vi.fn()
  renderWithDataRouter(
    <DomainPicker
      open
      onOpenChange={onOpenChange}
      domains={DOMAINS}
      selectedId="enforcement"
      onSelect={onSelect}
    />,
  )
  return { onSelect, onOpenChange }
}

const node = (name: string) => screen.getByRole('button', { name: new RegExp(name) })

describe('DomainPicker', () => {
  it('closes from its close button', async () => {
    const user = userEvent.setup()
    const { onOpenChange } = renderPicker()
    await user.click(screen.getByRole('button', { name: 'Close' }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("shows only each domain's icon in the ring, its name as the button's accessible name", () => {
    renderPicker()
    expect(node('Monitoring')).toHaveAccessibleName('Monitoring')
    expect(node('Monitoring').textContent).toBe('')
  })
  it('marks the selected domain and picks an open one', async () => {
    const user = userEvent.setup()
    const { onSelect, onOpenChange } = renderPicker()
    expect(node('Enforcement')).toHaveAttribute('aria-current', 'true')
    await user.click(node('Monitoring'))
    expect(onSelect).toHaveBeenCalledWith('monitoring')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("never picks a locked domain, and its panel says it's locked", async () => {
    const user = userEvent.setup()
    const { onSelect } = renderPicker()
    const locked = node('Intelligence')
    expect(locked).toHaveAttribute('aria-disabled', 'true')
    await user.click(locked)
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent('You do not have access to this domain')
  })

  it('shows the open domain beside the ring, and the hovered or focused one while it is', () => {
    renderPicker()
    expect(screen.getByRole('status')).toHaveTextContent('Enforcement')
    expect(node('Enforcement')).toHaveAttribute('aria-describedby', screen.getByRole('status').id)
    // focus shows the panel like a hover does (the dialog blocks pointer-leave in jsdom)
    act(() => node('Command Center').focus())
    expect(screen.getByRole('status')).toHaveTextContent('Command Center')
    act(() => node('Command Center').blur())
    expect(screen.getByRole('status')).toHaveTextContent('Enforcement')
  })

  it("treats the domain's whole sector as its hover and click area", async () => {
    const user = userEvent.setup()
    const { onSelect } = renderPicker()
    const sector = document.querySelector('path[data-domain-hit="command-center"]')
    if (!sector) throw new Error('no sector')
    await user.hover(sector)
    expect(screen.getByRole('status')).toHaveTextContent('Command Center')
    await user.click(sector)
    expect(onSelect).toHaveBeenCalledWith('command-center')
  })

  it("lists a domain's pages when there is no status for it, summarising the rest", async () => {
    const user = userEvent.setup()
    renderPicker()
    await user.hover(node('Monitoring'))
    const panel = screen.getByRole('status')
    expect(panel).toHaveTextContent('Device Health')
    expect(panel).toHaveTextContent('+2 more')
  })

  it("shows a domain's KPIs, its worst state and the latest alerts from the status source", async () => {
    const user = userEvent.setup()
    const status: DomainStatus = {
      kpis: [
        { labelKey: 'nav.enforcementViolationQueue', label: 'Violation Queue', value: 84 },
        { labelKey: 'nav.enforcementEvidenceReview', label: 'Evidence Review', value: 45 },
      ],
      alerts: [
        { id: 'a', severity: 'critical', textKey: 'x.a', text: 'Fines paused', minutesAgo: 2 },
        { id: 'b', severity: 'warning', textKey: 'x.b', text: 'Camera drift', minutesAgo: 90 },
        { id: 'c', severity: 'info', textKey: 'x.c', text: 'Backup done', minutesAgo: 30 },
        { id: 'd', severity: 'info', textKey: 'x.d', text: 'Not listed', minutesAgo: 5 },
      ],
      openAlerts: 6,
    }
    renderWithDataRouter(
      <DomainStatusContext.Provider value={(id) => (id === 'enforcement' ? status : undefined)}>
        <DomainPicker
          open
          onOpenChange={vi.fn()}
          domains={DOMAINS}
          selectedId={null}
          onSelect={vi.fn()}
        />
      </DomainStatusContext.Provider>,
    )
    await user.hover(node('Enforcement'))
    const panel = screen.getByRole('status')
    expect(panel).toHaveTextContent('Critical1 of 2 KPIs healthy · 6 open alerts')
    const kpis = screen.getAllByRole('list', { name: 'KPIs' })[0]
    expect(kpis).toHaveTextContent('Violation Queue84%Good')
    expect(kpis).toHaveTextContent('Evidence Review45%Critical')
    expect(panel).toHaveTextContent('+4 more')
    expect(panel).toHaveTextContent('Fines paused2m ago')
    expect(panel).toHaveTextContent('Camera drift2h ago')
    expect(panel).not.toHaveTextContent('Backup done')
    expect(panel).not.toHaveTextContent('Not listed')
  })

  it('keeps the centre logo while a domain of the ring is hovered', () => {
    renderPicker()
    const centre = screen.getByRole('button', { name: 'Close domain picker' })
    const logo = () => centre.querySelector('svg')
    // focus stands in for hover (the dialog blocks pointer-leave in jsdom)
    act(() => node('Enforcement').focus())
    expect(logo()).not.toHaveClass('opacity-0')
    expect(centre.querySelectorAll('svg')).toHaveLength(1)
  })

  it("swaps the centre logo for the hub's icon while the logo itself is hovered", () => {
    renderWithDataRouter(
      <DomainPicker
        open
        onOpenChange={vi.fn()}
        domains={[
          ...DOMAINS,
          { id: 'hub', labelKey: 'nav.configuration', hub: true, children: pages('h') },
        ]}
        selectedId={null}
        onSelect={vi.fn()}
      />,
    )
    const centre = screen.getByRole('button', { name: 'Configuration' })
    const logo = () => centre.querySelector('svg')
    act(() => node('Enforcement').focus())
    expect(logo()).not.toHaveClass('opacity-0')
    act(() => centre.focus())
    expect(logo()).toHaveClass('opacity-0')
    expect(centre.querySelectorAll('svg')).toHaveLength(2)
    act(() => centre.blur())
    expect(logo()).not.toHaveClass('opacity-0')
  })

  it('leaves a hub domain out of the ring and opens it from the centre logo', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const onOpenChange = vi.fn()
    renderWithDataRouter(
      <DomainPicker
        open
        onOpenChange={onOpenChange}
        domains={[
          ...DOMAINS,
          { id: 'hub', labelKey: 'nav.configuration', hub: true, children: pages('h') },
        ]}
        selectedId="enforcement"
        onSelect={onSelect}
      />,
    )
    expect(screen.getAllByRole('button', { name: 'Configuration' })).toHaveLength(1)
    expect(screen.queryByRole('button', { name: 'Close domain picker' })).not.toBeInTheDocument()
    // hovering the centre logo shows the hub beside the ring
    await user.hover(screen.getByRole('button', { name: 'Configuration' }))
    expect(screen.getByRole('status')).toHaveTextContent('Configuration')
    await user.click(screen.getByRole('button', { name: 'Configuration' }))
    expect(onSelect).toHaveBeenCalledWith('hub')
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
