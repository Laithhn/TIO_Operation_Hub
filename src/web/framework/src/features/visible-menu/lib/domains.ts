import { containsRoute, isRouteActive, type MenuNode } from '@/entities/menu'

/**
 * A menu is domain-shaped when every depth-0 node is a route-less group with children: the
 * depth-0 nodes are then domains (picked from the header's centre logo), and the selected
 * domain's children are the pages the header shows. Any other shape (a depth-0 leaf page, an
 * empty group) is a plain menu whose depth-0 nodes are themselves the header's pages - so a
 * backend that doesn't send domains yet keeps working unchanged. A `locked` domain may have no
 * children; at least one domain must be open.
 */
export function isDomainMenu(nodes: readonly MenuNode[]): boolean {
  return (
    nodes.some((node) => !node.locked) &&
    nodes.every((node) => !node.route && (node.locked || !!node.children?.length))
  )
}

/** Whether a page in `nodes` is the current page or one of its parents (a record or claim under
 * its list: `/claims/all/CAS-1` under `/claims/all`). The home route `/` parents nothing. */
function containsParentRoute(nodes: readonly MenuNode[], pathname: string): boolean {
  return nodes.some(
    (node) =>
      (node.route !== undefined && node.route !== '/' && isRouteActive(node.route, pathname)) ||
      (node.children !== undefined && containsParentRoute(node.children, pathname)),
  )
}

/**
 * The domain to show: the user's pick while it's still in the menu and doesn't contradict the
 * current page, else the domain that contains the current page (a deep link into another
 * domain) - by its exact route, then by a parent page's (a details page with no menu entry of
 * its own) - else the pick, else the first domain.
 */
export function resolveSelectedDomain(
  domains: readonly MenuNode[],
  selectedId: string | null,
  activeRoute: string,
): MenuNode | null {
  const picked = domains.find((domain) => domain.id === selectedId)
  if (picked && containsRoute([picked], activeRoute)) return picked
  const exact = domains.find((domain) => containsRoute([domain], activeRoute))
  if (exact) return exact
  if (picked && containsParentRoute([picked], activeRoute)) return picked
  return (
    domains.find((domain) => containsParentRoute([domain], activeRoute)) ??
    picked ??
    domains[0] ??
    null
  )
}

/** First route in depth-first order - where picking a domain navigates to. */
export function findFirstRoute(nodes: readonly MenuNode[]): string | null {
  for (const node of nodes) {
    if (node.route) return node.route
    const nested = node.children ? findFirstRoute(node.children) : null
    if (nested) return nested
  }
  return null
}
