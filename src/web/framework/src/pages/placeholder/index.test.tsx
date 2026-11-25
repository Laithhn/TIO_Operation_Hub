import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { setMenu } from '@/entities/menu'
import PlaceholderPage from './index'
import PlaceholderPageSkeleton from './Skeleton'

function createStoreWithMenu() {
  const store = createTestStore()
  store.dispatch(
    setMenu([
      {
        id: 'command-center',
        labelKey: 'nav.commandCenter',
        children: [
          {
            id: 'command-center-heatmap',
            labelKey: 'nav.commandCenterHeatmap',
            route: '/command-center/heatmap',
          },
        ],
      },
    ]),
  )
  return store
}

describe('PlaceholderPageSkeleton', () => {
  it('renders the route-level loading placeholder', () => {
    renderWithProviders(<PlaceholderPageSkeleton />)
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0)
  })
})

describe('PlaceholderPage', () => {
  it('renders the matched menu item title', () => {
    renderWithProviders(<PlaceholderPage />, {
      route: '/command-center/heatmap',
      store: createStoreWithMenu(),
    })
    expect(screen.getByRole('heading', { name: /heatmap/i })).toBeInTheDocument()
    expect(screen.getByText(/coming soon/i)).toBeInTheDocument()
  })

  it('renders not-found messaging for a path not in the menu', () => {
    renderWithProviders(<PlaceholderPage />, {
      route: '/does-not-exist',
      store: createStoreWithMenu(),
    })
    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument()
  })
})
