import { ChevronDown } from 'lucide-react'
import { NavLink, useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DynamicIcon,
  type IconName,
} from '@/shared/ui'
import { useHasPermission } from '@/entities/permission'
import { containsRoute, type MenuNode } from '@/entities/menu'

interface MenuItemProps {
  node: MenuNode
  depth?: number
  /** Controlled open state - only passed for top-level (depth 0) groups, which
   * accordion (one open at a time) via SideMenu's MenuList. Nested groups (if
   * the menu ever nests deeper than one level) fall back to Radix's own
   * uncontrolled state, defaulting open when they contain the active route. */
  isExpanded?: boolean
  onToggleExpand?: () => void
}

export function MenuItem({ node, depth = 0, isExpanded, onToggleExpand }: MenuItemProps) {
  const { t } = useTranslation()
  const location = useLocation()
  const permitted = useHasPermission(node.requiredPermission)

  if (!permitted) return null

  const label = t(node.labelKey)
  const hasChildren = !!node.children && node.children.length > 0

  if (hasChildren) {
    const isControlled = isExpanded !== undefined
    const isDescendantActive = containsRoute(node.children!, location.pathname)

    return (
      <li>
        <Collapsible
          {...(isControlled
            ? { open: isExpanded, onOpenChange: onToggleExpand }
            : { defaultOpen: isDescendantActive })}
        >
          <CollapsibleTrigger asChild>
            <button
              type="button"
              className={cn(
                'group relative flex h-8 w-full items-center justify-between gap-2 overflow-hidden rounded-md p-2 text-sm font-medium transition-all duration-300',
                'hover:bg-accent hover:text-accent-foreground hover:shadow-lg hover:shadow-primary/10',
                isDescendantActive
                  ? 'border-e-2 border-primary bg-accent text-accent-foreground shadow-lg shadow-primary/20'
                  : 'text-foreground',
              )}
            >
              <span className="relative z-10 flex items-center gap-3">
                {node.icon && (
                  <DynamicIcon
                    name={node.icon as IconName}
                    className={cn(
                      'size-4 shrink-0 transition-colors duration-300',
                      isDescendantActive ? 'text-primary' : 'group-hover:text-primary',
                    )}
                  />
                )}
                <span>{label}</span>
              </span>
              <span className="relative z-10">
                <ChevronDown className="size-4 shrink-0 -rotate-90 rtl:rotate-90 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-data-[state=open]:rotate-0" />
              </span>
              {/* hover "shimmer" sweep - matches Vitip.One.UI's sidebar button hover exactly.
                  group-hover:transition-transform is load-bearing: without it, transition-property
                  stays "opacity" only, so the translate jump on hover isn't animated at all - it
                  snaps instantly to fully off-screen while opacity fades in on the now-invisible
                  element, i.e. no visible sweep (confirmed via getComputedStyle().transitionProperty
                  never including "transform"/"translate"). Tailwind v4's transition-transform utility
                  covers the native `translate` property too (v4 split transform into
                  transform/translate/scale/rotate), unlike v3 where translate-x-* composited into
                  `transform` directly - see theme.css's sidebar-submenu keyframes comment for the
                  same category of v3-to-v4 animation gap. */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-primary/20 to-transparent opacity-0 transition-opacity duration-300 rtl:translate-x-full group-hover:translate-x-full group-hover:opacity-100 group-hover:transition-transform group-hover:duration-700 rtl:group-hover:-translate-x-full"
              />
            </button>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ul className="relative ms-6 mt-1 space-y-1 border-s-2 border-border ps-4">
              {/* gradient rail overlaid on the neutral border - brighter at the top, fading out
                  toward the bottom, matching Vitip.One.UI's submenu exactly */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 start-0 w-px bg-gradient-to-b from-primary/50 via-primary/20 to-transparent"
              />
              {/* a page that is also a group: a toggle can't open it, so its own page is the first row */}
              {node.route && (
                <MenuItem
                  node={{ id: `${node.id}-page`, labelKey: node.labelKey, route: node.route }}
                  depth={depth + 1}
                />
              )}
              {node.children!.map((child) => (
                <MenuItem key={child.id} node={child} depth={depth + 1} />
              ))}
            </ul>
          </CollapsibleContent>
        </Collapsible>
      </li>
    )
  }

  if (!node.route) {
    return (
      <li>
        <div className="flex items-center px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {node.icon && (
            <DynamicIcon name={node.icon as IconName} className="me-3 size-4 shrink-0" />
          )}
          <span>{label}</span>
        </div>
      </li>
    )
  }

  return (
    <li>
      <NavLink
        to={node.route}
        className={({ isActive }) =>
          cn(
            'group flex h-8 items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium transition-all duration-200',
            'hover:bg-accent/50 hover:text-accent-foreground',
            // bg-accent/text-accent-foreground, not bg-primary/10/text-primary - the latter (copied
            // from Vitip.One.UI's sidebar) measures 4.43:1 for this text size, just under WCAG AA's
            // 4.5:1 minimum (caught by the axe e2e suite); accent/accent-foreground is the same
            // semantic pairing already used for the active group header above and already clears it.
            isActive ? 'bg-accent font-semibold text-accent-foreground' : 'text-foreground',
          )
        }
      >
        {({ isActive }) =>
          node.icon ? (
            <>
              <DynamicIcon name={node.icon as IconName} className="size-4 shrink-0" />
              <span>{label}</span>
            </>
          ) : (
            <>
              {depth > 0 && (
                <span
                  className={cn(
                    'size-1.5 shrink-0 rounded-full transition-colors duration-200',
                    isActive ? 'bg-primary' : 'bg-muted-foreground/40 group-hover:bg-primary/60',
                  )}
                />
              )}
              <span>{label}</span>
            </>
          )
        }
      </NavLink>
    </li>
  )
}
