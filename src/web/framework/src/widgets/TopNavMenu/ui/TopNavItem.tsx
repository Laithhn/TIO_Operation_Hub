import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import type { MenuNode } from '@/entities/menu'
import { findFirstRoute } from '@/features/visible-menu'
import { cn } from '@/shared/lib'
import { areaClass } from '../lib/areaClass'
import { DynamicIcon, type IconName } from '@/shared/ui'

export interface TopNavItemProps {
  node: MenuNode
  isActive: boolean
  isOpen: boolean
  /** Only wired to the group-button branch below - opens the submenu on click. See the
   * "Clicking a top-level area" rule in docs/decisions/top-nav-shell-over-sidebar.md; this is
   * also the touch fallback for a hover-less tablet at >= md. A leaf area's real `<NavLink>`
   * navigates entirely on its own (React Router's default click handling) and never calls this -
   * a node with both `route` and `children` still renders as the group button below, so its
   * `route` is simply not actioned by click, only by its children. */
  onActivate: () => void
  onPointerEnter: () => void
  onFocus: () => void
  /** Shows the node's menu icon before its label (the floating nav bar's style); the docked
   * header shows labels only. The active item's icon takes the underline's accent colour. */
  withIcon?: boolean
  /** Lays the item out as a full-width row of a column (the floating nav's vertical layout). */
  vertical?: boolean
}

/** One depth-0 nav area. A group-only node (`children`, `route` or not) renders as a toggle
 * button; a leaf node (`route`, no `children`) renders as a real link so it participates in
 * e2e's `nav.getByRole('link')` count and keeps working with no JS. A route-less, child-less
 * node (shouldn't occur from a real menu, but the type allows it) renders as inert text. */
export function TopNavItem({
  node,
  isActive,
  isOpen,
  onActivate,
  onPointerEnter,
  onFocus,
  withIcon = false,
  vertical = false,
}: Readonly<TopNavItemProps>) {
  const { t } = useTranslation()
  const text = t(node.labelKey)
  const label =
    withIcon && node.icon ? (
      <>
        <DynamicIcon
          name={node.icon as IconName}
          aria-hidden="true"
          className={cn('size-4 shrink-0', isActive && 'text-[var(--top-nav-active-indicator)]')}
        />
        {text}
      </>
    ) : (
      text
    )
  const hasChildren = !!node.children && node.children.length > 0
  // A `submenu: 'sidebar'` group links to its first page; its pages then show in SectionRail.
  const sidebarRoute = node.submenu === 'sidebar' ? findFirstRoute(node.children ?? []) : null

  if (sidebarRoute) {
    return (
      <NavLink
        to={sidebarRoute}
        className={areaClass(isActive, vertical)}
        onPointerEnter={onPointerEnter}
        onFocus={onFocus}
      >
        {label}
      </NavLink>
    )
  }

  if (hasChildren) {
    return (
      <button
        type="button"
        aria-haspopup="true"
        aria-expanded={isOpen}
        className={areaClass(isActive, vertical)}
        onClick={onActivate}
        onPointerEnter={onPointerEnter}
        onFocus={onFocus}
      >
        {label}
      </button>
    )
  }

  if (node.route) {
    return (
      <NavLink
        to={node.route}
        className={areaClass(isActive, vertical)}
        onPointerEnter={onPointerEnter}
        onFocus={onFocus}
      >
        {label}
      </NavLink>
    )
  }

  return <span className={areaClass(false, vertical)}>{label}</span>
}
