import { isRouteActive, type MenuNode } from '@/entities/menu'

/** Prefix-match version of entities/menu's `containsRoute` (which is exact-match only - fine for
 * SideMenu's accordion auto-expand, but would drop the top-nav highlight for a detail/create/edit
 * route nested under an area, e.g. `/factories/new` under `/factories`). */
function containsActiveRoute(nodes: MenuNode[], pathname: string): boolean {
  return nodes.some(
    (node) =>
      (node.route && isRouteActive(node.route, pathname)) ||
      (node.children && containsActiveRoute(node.children, pathname)),
  )
}

/** Which top-level area (if any) the current pathname belongs to - prefix-matched so a page one
 * or more levels below an area's own route (or one of its leaves') still highlights that area. */
export function findActiveAreaId(areas: MenuNode[], pathname: string): string | null {
  return (
    areas.find(
      (area) =>
        (area.route && isRouteActive(area.route, pathname)) ||
        (area.children && containsActiveRoute(area.children, pathname)),
    )?.id ?? null
  )
}
