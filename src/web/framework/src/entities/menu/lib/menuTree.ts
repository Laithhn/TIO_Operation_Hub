import type { MenuNode } from '../model/types'

/** True if `pathname` is (or is a descendant of) any node's route in this subtree. Shared by
 * every surface that needs to know whether a group contains the active page (e.g. to
 * auto-expand it), so the same tree-walk isn't copy-pasted at each call site. */
export function containsRoute(nodes: MenuNode[], pathname: string): boolean {
  return nodes.some(
    (node) => node.route === pathname || (node.children && containsRoute(node.children, pathname)),
  )
}

/** Prefix match (not just exact) so a child route like `/factories/new` still highlights the
 * `/factories` leaf - mirrors react-router NavLink's default (non-`end`) matching. */
export function isRouteActive(route: string, pathname: string): boolean {
  return pathname === route || pathname.startsWith(`${route}/`)
}
