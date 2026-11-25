import type { ReactElement, ReactNode } from 'react'
import type { ReducersMapObject } from '@reduxjs/toolkit'
import { Provider } from 'react-redux'
import { RouterProvider } from 'react-router/dom'
import { MemoryRouter, createMemoryRouter, type RouteObject } from 'react-router'
import { render } from '@testing-library/react'
import { createFrameworkStore, type CreateFrameworkStoreOptions } from '@/app/model'
import { TooltipProvider } from '@/shared/ui'

/**
 * A fresh store per test, built by the same factory as the real app store so the two can never
 * drift apart. Pass `reducers`/`middleware` to test a component against an application slice.
 */
export function createTestStore<R extends ReducersMapObject = Record<never, never>>(
  options?: CreateFrameworkStoreOptions<R>,
) {
  return createFrameworkStore(options)
}

export function renderWithProviders(
  ui: ReactElement,
  {
    route = '/',
    store = createTestStore(),
  }: { route?: string; store?: ReturnType<typeof createTestStore> } = {},
) {
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <Provider store={store}>
        <TooltipProvider>
          <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        </TooltipProvider>
      </Provider>
    )
  }

  return { store, ...render(ui, { wrapper: Wrapper }) }
}

/**
 * Like renderWithProviders, but under a real data router (RouterProvider) instead of the plain
 * <MemoryRouter> above - required for any component using useMatches/useNavigation, which only
 * work under a data router (see PageProgressBar.test.tsx for the same constraint). `handle`
 * seeds the matched route's `handle` field (see app/router/pageRoute.ts's RouteHandle) for
 * components that read it, e.g. via entities/menu's useActiveMenuRoute. Pass `children` to test a
 * layout component (e.g. AppLayout) that reads its *child* route's handle via useMatches, rather
 * than its own - `handle` alone only seeds the top-level route.
 */
export function renderWithDataRouter(
  ui: ReactElement,
  {
    route = '/',
    store = createTestStore(),
    handle,
    children,
  }: {
    route?: string
    store?: ReturnType<typeof createTestStore>
    handle?: unknown
    children?: RouteObject[]
  } = {},
) {
  const router = createMemoryRouter([{ path: '*', element: ui, handle, children }], {
    initialEntries: [route],
  })

  function Wrapper() {
    return (
      <Provider store={store}>
        <TooltipProvider>
          <RouterProvider router={router} />
        </TooltipProvider>
      </Provider>
    )
  }

  return { store, ...render(<Wrapper />) }
}
