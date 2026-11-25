import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import type { MenuRouteHandle } from '@/entities/menu'

/**
 * Metadata a route attaches to itself via react-router's own `handle` field.
 * `Skeleton` is shown while this route's `lazy` chunk is pending - see
 * AppLayout, which resolves this generically via `matchRoutes` so a new page
 * is picked up automatically, with no AppLayout change required.
 * `chromeless` renders the page full-bleed UNDER the chrome (V1.18.0): the
 * header, top nav, breadcrumb strip and footer all stay; only `<main>`'s
 * padding (and the breadcrumb strip's top offset) drop, so a map can run edge
 * to edge beneath them. AppLayout reads it with `useMatches`. The `menuRoute`/
 * `crumb`/`parentCrumb` fields (see MenuRouteHandle) drive breadcrumb
 * resolution (widgets/Breadcrumbs) for a page with no menu node of its own.
 */
export interface RouteHandle extends MenuRouteHandle {
  Skeleton?: ComponentType
  chromeless?: boolean
}

export interface PageRouteConfig {
  /** Route path (relative for children of the authenticated shell, e.g.
   * 'ui-components'; absolute for top-level routes, e.g. '/login').
   * Omit entirely for the shell's index route. */
  path?: string
  /** The page module, as a dynamic import so it code-splits into its own
   * chunk: `() => import('@/pages/x')`. Must default-export the component. */
  page: () => Promise<{ default: ComponentType }>
  /** The page's eagerly-imported Skeleton (they're tiny). Wired as BOTH the
   * route's HydrateFallback (hard/first load of the URL) and handle.Skeleton
   * (client-side navigation - see AppLayout) so the two can never drift. */
  Skeleton: ComponentType
  /** Renders the page full-bleed under the chrome: `<main>` loses its padding
   * so content runs edge to edge beneath the header/top nav/breadcrumb strip,
   * which all stay mounted and visible (see RouteHandle). */
  chromeless?: boolean
  /** See MenuRouteHandle - forwarded onto the route's `handle` untouched. */
  menuRoute?: string
  crumb?: MenuRouteHandle['crumb']
  parentCrumb?: MenuRouteHandle['parentCrumb']
}

/**
 * The one way to declare a lazy page route. Bundles react-router's `lazy`
 * (which is what makes `useNavigation()`/PageProgressBar genuinely track the
 * chunk fetch - see createFrameworkRouter.tsx), `HydrateFallback`, and
 * `handle.Skeleton` from a single declaration, so forgetting one of them
 * (and silently regressing to stale-content-with-no-skeleton) isn't possible.
 */
export function pageRoute({
  path,
  page,
  Skeleton,
  chromeless,
  menuRoute,
  crumb,
  parentCrumb,
}: PageRouteConfig): RouteObject {
  const shared = {
    lazy: async () => ({ Component: (await page()).default }),
    HydrateFallback: Skeleton,
    handle: { Skeleton, chromeless, menuRoute, crumb, parentCrumb } satisfies RouteHandle,
  }
  return path === undefined ? { index: true, ...shared } : { path, ...shared }
}
