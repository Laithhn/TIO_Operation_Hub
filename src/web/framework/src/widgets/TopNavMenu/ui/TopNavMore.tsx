import { NavLink } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ChevronDown } from 'lucide-react'
import type { MenuNode } from '@/entities/menu'
import { usePermissions } from '@/entities/permission'
import { findFirstRoute, isMenuNodePermitted } from '@/features/visible-menu'
import { cn } from '@/shared/lib'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/shared/ui'
import { areaClass } from '../lib/areaClass'

/** The "More" button's chevron - also in the hidden row TopNavMenu measures the button in. */
export function TopNavMoreIcon() {
  return <ChevronDown aria-hidden="true" className="size-4 shrink-0" />
}

/** The selected entry: surface/selected, like a selected dropdown option. */
const ACTIVE_ITEM = 'bg-accent'

interface MoreEntryProps {
  node: MenuNode
  isActive: boolean
}

/** One page in the "More" menu, opening what its header item would: a sidebar group or a leaf
 * links to its (first) page; a group with a submenu bar lists its pages in a submenu. */
function MoreEntry({ node, isActive }: Readonly<MoreEntryProps>) {
  const { t } = useTranslation()
  const permissions = usePermissions()
  const label = t(node.labelKey)
  const children = (node.children ?? []).filter((child) => isMenuNodePermitted(child, permissions))
  const route =
    node.submenu === 'sidebar' || children.length === 0
      ? (node.route ?? findFirstRoute(children))
      : null

  if (route) {
    return (
      <DropdownMenuItem asChild className={cn(isActive && ACTIVE_ITEM)}>
        <NavLink to={route}>{label}</NavLink>
      </DropdownMenuItem>
    )
  }
  if (children.length === 0) {
    return <DropdownMenuItem disabled>{label}</DropdownMenuItem>
  }
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger className={cn(isActive && ACTIVE_ITEM)}>
        {label}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent>
        {children.map((child) => {
          const childRoute = child.route ?? findFirstRoute(child.children ?? [])
          return childRoute ? (
            <DropdownMenuItem key={child.id} asChild>
              <NavLink to={childRoute}>{t(child.labelKey)}</NavLink>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem key={child.id} disabled>
              {t(child.labelKey)}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  )
}

export interface TopNavMoreProps {
  /** The pages that don't fit in the header, in menu order. */
  areas: MenuNode[]
  activeAreaId: string | null
  /** Called as the pointer reaches the button - closes another page's open submenu bar. */
  onPointerEnter: () => void
}

/** The docked header's last item when its pages don't all fit: a "More" menu of the rest.
 * Underlined, like an active page, while the current page is one of them. */
export function TopNavMore({ areas, activeAreaId, onPointerEnter }: Readonly<TopNavMoreProps>) {
  const { t } = useTranslation()
  const isActive = areas.some((area) => area.id === activeAreaId)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          areaClass(isActive),
          'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[var(--top-nav-active-indicator)] focus-visible:ring-inset',
        )}
        onPointerEnter={onPointerEnter}
        data-testid="top-nav-more"
      >
        {t('topNav.more', 'More')}
        <TopNavMoreIcon />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {areas.map((area) => (
          <MoreEntry key={area.id} node={area} isActive={area.id === activeAreaId} />
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
