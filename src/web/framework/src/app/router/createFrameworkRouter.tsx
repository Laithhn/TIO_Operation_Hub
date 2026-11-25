import type { ReactNode } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { ROUTES } from '@/shared/config'
import { AppLayout } from '@/app/layout/AppLayout'
import { RootLayout } from '@/app/layout/RootLayout'
import { FooterStatusSlotContext } from '@/widgets/AppFooter'
import { SectionRailTopContext, type SectionRailTop } from '@/widgets/SectionRail'
import { DomainStatusContext, type DomainStatusSource } from '@/features/visible-menu'
import { SidePanelContext } from '@/app/layout/sidePanelSlot'
import { ProtectedRoute } from './ProtectedRoute'
import { RouteErrorBoundary } from './RouteErrorBoundary'
import { CatchAllRoute } from './CatchAllRoute'
import { AuthCallbackRoute } from './AuthCallbackRoute'
import { AuthenticatedRoutesContext } from './routesContext'
import { pageRoute } from './pageRoute'
// Eagerly imported (it's tiny) - wired in as the route's `HydrateFallback`,
// so it's visible the instant a hard/first load of /login starts, while the
// route's own chunk loads. The authenticated shell's own page skeletons live
// with their routes in the application's appRoutes.ts instead.
import LoginPageSkeleton from '@/pages/login/Skeleton'

export interface CreateFrameworkRouterOptions {
  /**
   * The application's page routes, rendered as children of the authenticated shell (AppLayout's
   * <Outlet />) - declared with `pageRoute()`; see `app/router/appRoutes.ts`.
   */
  authenticatedRoutes: RouteObject[]
  /**
   * The application's status cells in the footer (shown only while signed in) - usually an
   * element rendering `FooterStatusBar` from `@vitip/web-framework/widgets/AppFooter`.
   */
  footerStatus?: ReactNode
  /**
   * Each domain's status (KPIs and latest alerts) by its menu id, shown in the domain picker beside
   * the ring while the domain is hovered. Without it the picker shows a domain's pages instead.
   */
  domainStatus?: DomainStatusSource
  /**
   * The application's content at the top of the section rail (the sidebar beside a page), drawn
   * per rail view - e.g. an assistant docked there. See SectionRailTop.
   */
  sectionRailTop?: SectionRailTop
  /**
   * The application's side panel at the end edge of the signed-in shell, beside the page and
   * under the header - the page narrows to make room for it (see sidePanelSlot.ts).
   */
  sidePanel?: ReactNode
}

/**
 * Builds the browser router for an application on this framework. The framework owns every
 * route that isn't a page of the application's own: the login page, the OIDC callback, the
 * protected authenticated shell, and the catch-all - the application only supplies what goes
 * inside the shell.
 */
export function createFrameworkRouter({
  authenticatedRoutes,
  footerStatus,
  domainStatus,
  sectionRailTop,
  sidePanel,
}: CreateFrameworkRouterOptions) {
  return createBrowserRouter([
    {
      // Wraps every route below with the app-wide footer (see RootLayout) -
      // login, the authenticated shell, and the catch-all all render inside
      // its <Outlet />. The route table is provided here, above RootLayout, so
      // AppLayout can resolve pending-navigation skeletons wherever it renders.
      element: (
        <AuthenticatedRoutesContext.Provider value={authenticatedRoutes}>
          <FooterStatusSlotContext.Provider value={footerStatus ?? null}>
            <DomainStatusContext.Provider value={domainStatus ?? null}>
              <SectionRailTopContext.Provider value={sectionRailTop ?? null}>
                <SidePanelContext.Provider value={sidePanel}>
                  <RootLayout />
                </SidePanelContext.Provider>
              </SectionRailTopContext.Provider>
            </DomainStatusContext.Provider>
          </FooterStatusSlotContext.Provider>
        </AuthenticatedRoutesContext.Provider>
      ),
      children: [
        {
          // pageRoute uses react-router's own route `lazy` (not
          // React.lazy()+Suspense): `useNavigation()` - and therefore
          // PageProgressBar - only tracks the router's own loaders/actions/lazy
          // promises, not an arbitrary Suspense boundary sitting inside a plain
          // `element`. With React.lazy()+Suspense (the old approach here),
          // navigation.state never left 'idle' while a page's chunk fetched, so
          // the progress bar could never show - confirmed by forcing a real
          // multi-second delay on the chunk request and polling it the whole
          // time. The Skeleton fires as `HydrateFallback` on a hard/first load
          // of the URL; for client-side navigations the previous page stays up,
          // signalled by PageProgressBar (and, for routes inside the
          // authenticated shell, swapped for `handle.Skeleton` by AppLayout).
          ...pageRoute({
            path: ROUTES.login,
            page: () => import('@/pages/login'),
            Skeleton: LoginPageSkeleton,
          }),
          errorElement: <RouteErrorBoundary />,
        },
        {
          // Not a page (no pageRoute() entry, no menu node) - the OIDC redirect target. Outside
          // ProtectedRoute (there is no session yet when this renders) and before the catch-all.
          path: ROUTES.authCallback,
          element: <AuthCallbackRoute />,
          errorElement: <RouteErrorBoundary />,
        },
        {
          path: '/',
          element: (
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          ),
          errorElement: <RouteErrorBoundary />,
          children: authenticatedRoutes,
        },
        {
          // The one catch-all for every unmatched path - see CatchAllRoute for
          // why this can't also be split into a nested route under the
          // authenticated layout.
          path: '*',
          element: <CatchAllRoute />,
          errorElement: <RouteErrorBoundary />,
        },
      ],
    },
  ])
}
