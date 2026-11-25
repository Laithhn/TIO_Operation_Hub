import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import { isRouteActive, type MenuNode } from '@/entities/menu'
import { usePermissions } from '@/entities/permission'
import { isMenuNodePermitted } from '@/features/visible-menu'
import { cn } from '@/shared/lib'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui'

/** Plain text entries (no pill/radius), the active one carrying a mint underline - the finalized
 * design's submenu is a flat strip of labels, not a row of chips. */
function subItemClass(isActive: boolean): string {
  return cn(
    'relative flex h-6 items-center whitespace-nowrap px-4 text-sm transition-colors duration-150',
    isActive
      ? 'text-[var(--top-nav-fg)] after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:bg-[var(--top-nav-submenu-active)]'
      : 'text-[var(--top-nav-fg-dim)] hover:text-[var(--top-nav-fg)]',
  )
}

interface SubNavItemProps {
  item: MenuNode
  activeRoute: string
  onNavigate: () => void
}

/** A depth-1 submenu entry. A depth-2+ entry (children of a submenu item) renders as a
 * DropdownMenu off its trigger instead of a third nav row - see the Depth >=2 decision in
 * docs/decisions/top-nav-shell-over-sidebar.md. */
function SubNavItem({ item, activeRoute, onNavigate }: Readonly<SubNavItemProps>) {
  const { t } = useTranslation()
  const permissions = usePermissions()
  const label = t(item.labelKey)
  const isActive = !!item.route && isRouteActive(item.route, activeRoute)
  const grandchildren = (item.children ?? []).filter((child) =>
    isMenuNodePermitted(child, permissions),
  )

  if (grandchildren.length > 0) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger className={subItemClass(isActive)}>{label}</DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          {grandchildren.map((grandchild) =>
            grandchild.route ? (
              <DropdownMenuItem key={grandchild.id} asChild>
                <NavLink to={grandchild.route} onClick={onNavigate}>
                  {t(grandchild.labelKey)}
                </NavLink>
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem key={grandchild.id} disabled>
                {t(grandchild.labelKey)}
              </DropdownMenuItem>
            ),
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  if (!item.route) {
    return <span className={cn(subItemClass(false), 'cursor-default')}>{label}</span>
  }

  return (
    <NavLink to={item.route} onClick={onNavigate} className={subItemClass(isActive)}>
      {label}
    </NavLink>
  )
}

export interface SubNavBarProps {
  area: MenuNode
  activeRoute: string
  onNavigate: () => void
  onPointerEnter: () => void
  onPointerLeave: () => void
  /** Where the panel opens: under the nav (default), or - for the floating nav's vertical
   * column - beside it, on the physical left or right (towards the screen's middle). */
  placement?: 'below' | 'left' | 'right'
}

/** Beside-the-column panels: a stacked list flush against the column's side. */
const SIDE_PANEL_CLASS =
  'absolute top-0 z-40 flex min-w-48 flex-col items-stretch gap-1 border border-[var(--top-nav-floating-border)] bg-[var(--top-nav-submenu-bg)] p-2 backdrop-blur-sm animate-in fade-in-0 duration-150'

/** The active/hovered area's children, as a content-width panel centred under the header's logo
 * button - overlays the page rather than reserving layout height (see the Submenu decision in
 * docs/decisions/top-nav-shell-over-sidebar.md). */
export function SubNavBar({
  area,
  activeRoute,
  onNavigate,
  onPointerEnter,
  onPointerLeave,
  placement = 'below',
}: Readonly<SubNavBarProps>) {
  const { t } = useTranslation()
  const permissions = usePermissions()
  const items = (area.children ?? []).filter((child) => isMenuNodePermitted(child, permissions))

  if (items.length === 0) return null

  return (
    // Plain container, no `role="menu"` - its children are navigation links/buttons, not
    // action menu items, so the ARIA menu widget's required-children and arrow-key-navigation
    // contract doesn't apply here (and role="menu" without it would fail the axe a11y gate).
    <div
      aria-label={t(area.labelKey)}
      // A flat, square-cornered rectangle flush against the header's bottom edge (`top-full`
      // works because the nav is exactly --layout-header-height tall - see TopNavMenu), with
      // enough top padding that the items clear the logo button hanging over the panel's top
      // edge (the logo's lower half, 18px).
      className={cn(
        // Physical margins on purpose, paired with the physical `right-full`/`left-full` they
        // offset: `placement` comes from the floating rail's own viewport position (TopNavMenu's
        // `dock.x >= 0.5`), which is a screen side, not a reading-order side, so it does not flip
        // with `dir`. The logical `me-2`/`ms-2` these replace put the gap on the panel's far edge
        // in Arabic, leaving the panel flush against the rail.
        placement === 'left' && [SIDE_PANEL_CLASS, 'right-full mr-2'],
        placement === 'right' && [SIDE_PANEL_CLASS, 'left-full ml-2'],
        placement === 'below' && [
          // ~32px tall (pt-2 + h-6 items), the design's ~80% panel-to-header ratio; the items
          // still clear the logo's lower edge dipping over the panel's top (see TopNavMenu). Wide
          // like the design's: a generous minimum width with the items spread across it, so the
          // panel (and its top separator line) reads as a broad band under the header.
          'absolute start-1/2 top-full z-40 flex min-w-[40vw] -translate-x-1/2 items-center justify-evenly gap-8 px-8 pt-2',
          // 2px top border = the separation line between header and submenu in the design. No
          // shadow: a drop shadow bleeding up onto the header made the line read as a thick band.
          'border-t-2 border-[var(--top-nav-submenu-border)] bg-[var(--top-nav-submenu-bg)] backdrop-blur-sm',
          'animate-in fade-in-0 slide-in-from-top-1 duration-150 rtl:translate-x-1/2',
        ],
      )}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {items.map((item) => (
        <SubNavItem key={item.id} item={item} activeRoute={activeRoute} onNavigate={onNavigate} />
      ))}
    </div>
  )
}
