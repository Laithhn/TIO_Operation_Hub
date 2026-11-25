import type { ReactNode } from 'react'
import { useContext, useMemo, useState } from 'react'
import { Outlet, matchRoutes, useLocation, useMatches, useNavigation } from 'react-router'
import type { RouteObject } from 'react-router'
import { BrandPreviewBanner } from '@/entities/branding'
import { AppHeader } from '@/widgets/AppHeader'
import { SideMenu } from '@/widgets/SideMenu'
import { FloatingNavMenu } from '@/widgets/FloatingNavMenu'
import { PageProgressBar } from '@/widgets/PageProgressBar'
import { TopNavMenu } from '@/widgets/TopNavMenu'
import { SectionRail } from '@/widgets/SectionRail'
import { useFocusMode } from '@/features/focus-mode'
import { useTheme } from '@/features/theme-toggle'
import { cn, useScrollRestoration } from '@/shared/lib'
import { BrandLoaderOverlay } from '@/shared/ui'
import type { RouteHandle } from '@/app/router/pageRoute'
import { AuthenticatedRoutesContext } from '@/app/router/routesContext'
import { setFooterSlot } from './footerSlot'
import { useSidePanel } from './sidePanelSlot'

interface AppLayoutProps {
  /** Defaults to <Outlet /> for normal nested-route usage; pass explicit
   * children to reuse the shell outside the route tree (see CatchAllRoute,
   * which can't rely on Outlet since it isn't nested under this layout's
   * own route - see router/index.tsx for why the catch-all needed to live
   * at the top level instead of nested here). */
  children?: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  const [isMobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { isActive: isFocusMode } = useFocusMode()
  const { mode } = useTheme()
  const navigation = useNavigation()
  const matches = useMatches()
  // main's own scroll position, restored across navigation - see useScrollRestoration for why
  // react-router's <ScrollRestoration> (window-only) doesn't cover this shell.
  const { pathname } = useLocation()
  const scrollRestorationRef = useScrollRestoration<HTMLElement>(pathname)
  const sidePanel = useSidePanel()
  // The application's page routes, provided by createFrameworkRouter (see
  // routesContext.ts) - this shell never imports the route table itself.
  // Re-nested under a synthetic '/' purely so `matchRoutes` can resolve the
  // same relative child paths ('' for index, 'ui-components') against an
  // absolute pending pathname.
  const authenticatedRoutes = useContext(AuthenticatedRoutesContext)
  const routeTreeForMatching = useMemo<RouteObject[]>(
    () => [{ path: '/', children: authenticatedRoutes }],
    [authenticatedRoutes],
  )

  // Chromeless routes (see RouteHandle in pageRoute.ts - e.g. the home dashboard's full-bleed map)
  // mean "content runs edge-to-edge under the chrome", not "no chrome" (V1.18.0 - the top-nav shell
  // stays visible over a full-bleed map, matching the finalized design; see the `chromeless`
  // redefinition in docs/decisions/top-nav-shell-over-sidebar.md). The header/nav only collapse
  // for focus mode, which is the sole route to the floating-nav fallback (the centre logo opens
  // the domain picker instead of hiding the nav - see TopNavMenu).
  const isChromeless = matches.some(
    (match) => (match.handle as RouteHandle | undefined)?.chromeless,
  )
  const hideChrome = isFocusMode
  // The floating menu is the navigation fallback whenever the top nav isn't usable - focus mode
  // (header gone entirely).
  const showFloatingNav = isFocusMode

  // pageRoute() routes use react-router's own `lazy` (not React.lazy +
  // Suspense) so `navigation.state` genuinely reflects a route-chunk fetch -
  // see createFrameworkRouter.tsx's comment. The router-level tradeoff of `lazy`
  // is that it leaves the outgoing page mounted until the incoming one
  // resolves, rather than swapping to a per-route Suspense fallback right
  // away. Reinstate that immediate, page-shaped loading feedback here instead
  // of leaving stale content on screen: while a navigation to a route this
  // layout owns is pending, resolve its `handle.Skeleton` via `matchRoutes`
  // and show that in place of the (still-current) outlet content, with
  // `BrandLoaderOverlay` layered on top so the spinning-logo signature stays
  // visible too - resolved generically off the provided route table rather
  // than a hardcoded pathname map, so a new page added there is picked up
  // automatically with no change here.
  const pendingSkeleton = useMemo(() => {
    if (navigation.state === 'idle' || !navigation.location) return undefined
    const matches = matchRoutes(routeTreeForMatching, navigation.location)
    const Skeleton = (matches?.at(-1)?.route.handle as RouteHandle | undefined)?.Skeleton
    return Skeleton ? <Skeleton /> : undefined
  }, [navigation.state, navigation.location, routeTreeForMatching])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PageProgressBar />
      {/* While an admin previews a draft brand: across the top, above the header and rail. */}
      <BrandPreviewBanner />
      {/* overflow-hidden + fixed-inner-height + animated-container-height, so AppHeader keeps
       * its own --layout-header-height and stays mounted throughout - this layout's own useFocusMode
       * Escape/F11 listener keeps working while the header is visually
       * hidden, the same reason RootLayout keeps AppFooter mounted the same way. */}
      {/* overflow-hidden only while collapsed: the top nav's submenu bar is an absolutely
       * positioned overlay hanging BELOW the header (see SubNavBar), so a permanent
       * overflow-hidden here would clip it to the header's 46px and it would never show -
       * confirmed in a real browser, invisible to jsdom. */}
      <div
        className={cn(
          'shrink-0 transition-[height] duration-200 ease-linear',
          hideChrome ? 'h-0 overflow-hidden' : 'h-[var(--layout-header-height)]',
        )}
      >
        <AppHeader onMenuButtonClick={() => setMobileMenuOpen(true)} nav={<TopNavMenu />} />
      </div>
      <div className="flex min-h-0 flex-1 overflow-hidden">
        <SideMenu isMobileOpen={isMobileMenuOpen} onMobileOpenChange={setMobileMenuOpen} />
        {/* The current page's sidebar group (e.g. Operational Data), if any - see SectionRail. */}
        <SectionRail />
        {/* `relative` + non-scrolling, so BrandLoaderOverlay's `absolute inset-0` anchors to the
         * visible viewport region rather than <main>'s full scrollable content height (which
         * would push a tall page's centered logo below the fold). */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="relative flex min-h-0 flex-1 flex-col">
            <main
              ref={scrollRestorationRef}
              className={cn('flex-1 overflow-auto', !isChromeless && 'p-4 md:p-6')}
            >
              {pendingSkeleton ?? children ?? <Outlet />}
            </main>
            {pendingSkeleton && <BrandLoaderOverlay mode={mode} />}
          </div>
          {/* RootLayout's AppFooter shows here, under the page and beside the sidebar, which
           * so runs down to the screen's foot (footerSlot.ts). */}
          <div ref={setFooterSlot} className="shrink-0" />
        </div>
        {/* The application's side panel, at the end edge beside the page (sidePanelSlot.ts). */}
        {sidePanel}
      </div>
      {showFloatingNav && <FloatingNavMenu />}
    </div>
  )
}
