import { Fragment, type ReactNode } from 'react'
import { Link, useMatches } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Home } from 'lucide-react'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/shared/ui'
import { useMenu, useActiveMenuRoute, type MenuNode, type MenuRouteHandle } from '@/entities/menu'
import { useSelectedDomain } from '@/features/visible-menu'

/** Root-to-node chain for the first menu node whose `route` matches `pathname` exactly. */
function findPath(nodes: MenuNode[], pathname: string): MenuNode[] | null {
  for (const node of nodes) {
    if (node.route === pathname) return [node]
    if (node.children) {
      const childPath = findPath(node.children, pathname)
      if (childPath) return [node, ...childPath]
    }
  }
  return null
}

/**
 * Root-to-node chain for the nearest menu node whose `route` is an ancestor (exact or
 * path-prefix) of `pathname` - used for a page with no menu node of its own (e.g. a create/edit/
 * detail child route nested under a list page).
 */
function findAncestorPath(nodes: MenuNode[], pathname: string): MenuNode[] | null {
  for (const node of nodes) {
    if (node.children) {
      const childPath = findAncestorPath(node.children, pathname)
      if (childPath) return [node, ...childPath]
    }
    if (node.route && (pathname === node.route || pathname.startsWith(`${node.route}/`))) {
      return [node]
    }
  }
  return null
}

/**
 * Header breadcrumb trail built from the login-API-driven menu tree (entities/menu) instead of a
 * static route-label map - see the Dynamic menu security rule in docs/PROJECT_PLAN.md, which this
 * must stay consistent with. A page with no menu node of its own (any create/edit/detail route)
 * still gets a trail: it resolves to the nearest ancestor menu node, then appends its own route's
 * `handle.crumb` static label, if any - see app/router/pageRoute.ts's `pageRoute()` and
 * MenuRouteHandle.
 */
export function Breadcrumbs() {
  const { t } = useTranslation()
  const menu = useMenu()
  // With a domain-shaped menu the trail runs through the selected domain only (Home > Domain >
  // Page) - the same page can appear under several domains, and the trail follows the one shown.
  const { domain } = useSelectedDomain()
  const items = domain ? [domain] : menu
  const effectivePath = useActiveMenuRoute()
  const matches = useMatches()

  const menuPath = findPath(items, effectivePath) ?? findAncestorPath(items, effectivePath) ?? []

  const deepestMatch = matches[matches.length - 1] as
    { handle?: MenuRouteHandle; params: Readonly<Record<string, string | undefined>> } | undefined
  const handle = deepestMatch?.handle
  // A page reached by drilling into another non-menu page declares that parent via
  // `handle.parentCrumb` - see MenuRouteHandle. Not derivable from useMatches() itself: a flat
  // sibling route declared alongside its "parent" page (rather than nested under it) means
  // react-router's match chain only ever contains the single deepest-matched route, never its
  // sibling "parent" page too.
  const parentCrumb = handle?.parentCrumb?.(deepestMatch?.params ?? {}) ?? null
  const ownLabel = handle?.crumb?.(deepestMatch?.params ?? {}) ?? null

  const trail = [
    ...menuPath.map((node) => ({
      key: node.id,
      label: t(node.labelKey),
      to: node.route ?? null,
    })),
    ...(parentCrumb ? [{ key: 'parent-crumb', label: parentCrumb.label, to: parentCrumb.to }] : []),
    ...(ownLabel ? [{ key: 'own-crumb', label: ownLabel, to: null }] : []),
  ]

  return (
    <Breadcrumb>
      {/* Breadcrumbs only ever render inside the always-navy overlay strip AppLayout mounts them
          in (see theme.css's --breadcrumb-strip-* tokens) - the shared/ui primitives default to
          text-muted-foreground/text-foreground, both tuned for light page backgrounds
          (text-foreground even resolves to the same navy as the strip itself, i.e. invisible
          text). Override to the strip's own foreground tokens instead of fixing this in the
          generic primitives, which have no other, non-strip consumer today. The leaf crumb is
          emphasised (full foreground); ancestors and the separators dim slightly. */}
      <BreadcrumbList className="text-[var(--breadcrumb-strip-fg-dim)]">
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link
              to="/"
              aria-label={t('breadcrumb.home', 'Home')}
              className="text-[var(--breadcrumb-strip-fg-dim)] hover:text-[var(--breadcrumb-strip-fg)]"
            >
              <Home className="size-4" />
            </Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {trail.map((item, index) => {
          const isLast = index === trail.length - 1
          let content: ReactNode
          if (isLast) {
            content = (
              <BreadcrumbPage className="font-semibold text-[var(--breadcrumb-strip-fg)]">
                {item.label}
              </BreadcrumbPage>
            )
          } else if (item.to) {
            content = (
              <BreadcrumbLink asChild>
                <Link to={item.to} className="hover:text-[var(--breadcrumb-strip-fg)]">
                  {item.label}
                </Link>
              </BreadcrumbLink>
            )
          } else {
            content = <span>{item.label}</span>
          }
          return (
            <Fragment key={item.key}>
              <BreadcrumbSeparator />
              <BreadcrumbItem>{content}</BreadcrumbItem>
            </Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}
