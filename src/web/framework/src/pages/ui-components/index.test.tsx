import { describe, expect, it, vi } from 'vitest'
import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import UiComponentsPage from './index'

// The maps tab mounts Leaflet/MapLibre/ArcGIS surfaces that need a real browser
// canvas/layout - stub the map libraries (their own logic is covered by the
// shared/ui tests and e2e) so the tab's showcase code itself can execute.
vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="map-leaflet">{children}</div>
  ),
  TileLayer: () => null,
  Marker: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
  Popup: ({ children }: { children?: React.ReactNode }) => <div>{children}</div>,
}))
vi.mock('react-esri-leaflet', () => ({
  DynamicMapLayer: () => <div data-testid="esri-layer" />,
}))
vi.mock('@/shared/ui/Map3DView', () => ({
  default: () => <div data-testid="map3d-view" />,
}))

describe('UiComponentsPageSkeleton', () => {
  it('renders the route-level loading placeholder', async () => {
    const { default: PageSkeleton } = await import('./Skeleton')
    renderWithProviders(<PageSkeleton />)
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0)
  })
})

describe('UiComponentsPage', () => {
  it('renders', () => {
    renderWithProviders(<UiComponentsPage />)
    expect(screen.getByRole('heading', { name: /UI Components/i })).toBeInTheDocument()
  })

  // The data table's live-refresh demo re-randomizes a row every 1500ms via a real
  // `setInterval` - relying on that much wall-clock time actually elapsing during a test made
  // coverage of the callback depend on CI's machine load (confirmed: it landed the framework's
  // coverage floor below threshold, passing under a loaded multi-worker run but not under a
  // fast, less-contended single-worker one). Invoking the captured callback directly makes the
  // coverage - and the assertion that it doesn't throw - deterministic regardless of timing.
  it("runs the data table's live-refresh interval callback without throwing", () => {
    const setIntervalSpy = vi.spyOn(window, 'setInterval')
    renderWithProviders(<UiComponentsPage />)

    const refreshCallback = setIntervalSpy.mock.calls.find(([, delay]) => delay === 1500)?.[0] as
      (() => void) | undefined
    expect(refreshCallback).toBeDefined()

    expect(() => act(() => refreshCallback!())).not.toThrow()
    setIntervalSpy.mockRestore()
  })

  it('walks through every showcase tab without errors', async () => {
    const user = userEvent.setup()
    renderWithProviders(<UiComponentsPage />)

    for (const tabName of [
      /forms/i,
      /overlays/i,
      /feedback/i,
      /data table/i,
      /charts/i,
      /maps/i,
      /typography/i,
    ]) {
      await user.click(screen.getByRole('tab', { name: tabName }))
      expect(screen.getByRole('tabpanel')).toBeInTheDocument()
    }
  })

  it('opens the dialog showcase from the overlays tab', async () => {
    const user = userEvent.setup()
    renderWithProviders(<UiComponentsPage />)

    await user.click(screen.getByRole('tab', { name: /overlays/i }))
    const panel = within(screen.getByRole('tabpanel'))

    const dialogTrigger = panel
      .getAllByRole('button')
      .find((el) => /dialog/i.test(el.textContent ?? ''))
    expect(dialogTrigger).toBeDefined()
    await user.click(dialogTrigger!)

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })
})
