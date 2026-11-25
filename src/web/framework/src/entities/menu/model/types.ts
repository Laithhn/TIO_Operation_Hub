/**
 * Shape returned by the login API. The client never holds a static list of
 * pages - only what this response contains is ever rendered as a menu item,
 * so an unauthorized user cannot discover pages they aren't permitted to see
 * by inspecting the bundle (see docs/PROJECT_PLAN.md - "Dynamic, security-driven menu").
 */
export interface MenuNode {
  id: string
  /** i18n key, translated by the widget that renders the menu - never a raw label. */
  labelKey: string
  /** Optional i18n key for a one-line description - shown for a domain (a depth-0 node of a
   * domain-shaped menu) in the domain picker's hover card. Never raw text, same as labelKey. */
  descriptionKey?: string
  /** kebab-case lucide icon name (e.g. "layout-dashboard"), lazy-loaded via lucide-react/dynamic. */
  icon?: string
  /** client route path this node navigates to; omitted for group-only nodes. */
  route?: string
  /** permission key required to render/navigate to this node. */
  requiredPermission?: string
  /** A domain (depth-0 node of a domain-shaped menu) the caller can see but not open - the domain
   * picker shows it greyed out with a lock, and it can never be selected. A locked domain may be
   * sent without children (its pages stay hidden). */
  locked?: boolean
  /** The hub domain (depth-0 node of a domain-shaped menu): the domain picker leaves it out of
   * the ring and opens it from the centre logo instead. At most one domain should set it. */
  hub?: boolean
  /** How a group page's children are shown: a submenu band under the top nav (`'bar'`, the
   * default), or a rail of icons down the screen's start edge (`'sidebar'`, widgets/SectionRail)
   * shown while one of them is open - the group's nav item then links to its first page. */
  submenu?: 'bar' | 'sidebar'
  children?: MenuNode[]
}

/**
 * Route `handle` fields consumed by the menu system (TopNavMenu's active-area highlight and the
 * Breadcrumbs widget). Declared here (entities/menu) rather than in app/router/pageRoute.ts
 * so both can import it without depending on the app layer above them - app/router's own
 * RouteHandle extends this.
 */
export interface MenuRouteHandle {
  /** Overrides which menu-node route this page's active-highlight/breadcrumb chain resolves
   * against, for a page whose URL nests under an unrelated menu node's path (e.g. a page
   * conceptually belonging under one menu node even though its URL nests under another's path). */
  menuRoute?: string
  /** Static breadcrumb label for a route with no menu node of its own (e.g. a create/edit/detail
   * child route) - appended after the resolved menu-node chain. Params-only (no data fetching),
   * keeping the Breadcrumbs widget generic. */
  crumb?: (params: Readonly<Record<string, string | undefined>>) => string
  /** An extra breadcrumb entry inserted between the resolved menu-node chain and this route's own
   * `crumb`, for a page whose real parent in the UI is another non-menu page rather than the
   * nearest ancestor menu node itself - without this, drilling into that intermediate page is
   * skipped from the trail and can't be clicked back to. Params-only, same constraint as `crumb`. */
  parentCrumb?: (
    params: Readonly<Record<string, string | undefined>>,
  ) => { label: string; to: string } | null
}
