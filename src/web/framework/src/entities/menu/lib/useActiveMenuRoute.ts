import { useLocation, useMatches } from 'react-router'
import type { MenuRouteHandle } from '../model/types'

/**
 * The pathname menu active-state/breadcrumb resolution should use - the deepest matched route's
 * `handle.menuRoute` override if present, else the real `location.pathname`. Centralized so any
 * nav active-highlight (TopNavMenu) and the Breadcrumbs widget can never disagree about which
 * page is "really" active.
 */
export function useActiveMenuRoute(): string {
  const location = useLocation()
  const matches = useMatches()

  for (let i = matches.length - 1; i >= 0; i--) {
    const handle = matches[i].handle as MenuRouteHandle | undefined
    if (handle?.menuRoute) return handle.menuRoute
  }
  return location.pathname
}
