import { useState } from 'react'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { LogOut, User as UserIcon } from 'lucide-react'
import {
  Avatar,
  AvatarFallback,
  IconButton,
  ScrollArea,
  Sheet,
  SheetContent,
  Typography,
} from '@/shared/ui'
import { closeOnLinkClick } from '@/shared/lib'
import { containsRoute, type MenuNode } from '@/entities/menu'
import { getInitials, useCurrentUser } from '@/entities/user'
import { useLogout } from '@/features/auth'
import { LanguageSwitch } from '@/features/language-switch'
import { DomainPicker, useSelectedDomain } from '@/features/visible-menu'
import { MenuItem } from './MenuItem'

interface SideMenuProps {
  isMobileOpen: boolean
  onMobileOpenChange: (open: boolean) => void
}

/**
 * Top-level groups behave as a single-open accordion (opening one closes any
 * other), mirroring Vitip.One.UI's sidebar - the group containing the active
 * route auto-expands on navigation, and the user can still manually toggle
 * any group afterward.
 */
interface MenuListProps {
  items: MenuNode[]
  /** The selected domain's label, shown as the list heading in place of the generic one. */
  heading?: string
  /** Opens the domain picker - omitted when there's no other domain to switch to. */
  onChangeDomain?: () => void
}

function MenuList({ items, heading, onChangeDomain }: Readonly<MenuListProps>) {
  const { t } = useTranslation()
  const location = useLocation()
  const activeAreaId =
    items.find((node) => node.children && containsRoute(node.children, location.pathname))?.id ??
    null

  // "Adjust state during render" (react.dev pattern) rather than an effect,
  // so the accordion re-syncs to the active route the moment location.pathname
  // changes without an extra render/flicker - while still letting the user
  // manually toggle any group afterward without this fighting their click.
  const [expandedId, setExpandedId] = useState(activeAreaId)
  const [syncedPathname, setSyncedPathname] = useState(location.pathname)
  if (location.pathname !== syncedPathname) {
    setSyncedPathname(location.pathname)
    setExpandedId(activeAreaId)
  }

  return (
    <>
      <div className="px-2 pb-2 pt-1">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {heading ?? t('sideMenu.platform', 'Platform')}
          </span>
          {onChangeDomain && (
            <button
              type="button"
              onClick={onChangeDomain}
              className="shrink-0 cursor-pointer text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t('sideMenu.changeDomain', 'Change domain')}
            </button>
          )}
        </div>
        <div className="mt-2 h-px bg-gradient-to-r from-primary/40 to-transparent" />
      </div>
      <ul className="flex flex-col gap-1">
        {items.map((node) => (
          <MenuItem
            key={node.id}
            node={node}
            isExpanded={node.children ? expandedId === node.id : undefined}
            onToggleExpand={() =>
              setExpandedId((current) => (current === node.id ? null : node.id))
            }
          />
        ))}
      </ul>
    </>
  )
}

/**
 * Mobile-only navigation drawer (V1.18.0 - the desktop rail this used to also render was replaced
 * by the horizontal `widgets/TopNavMenu`; see docs/decisions/top-nav-shell-over-sidebar.md). A
 * horizontal top nav can't fit the 360-390px responsive floor, so this off-canvas Sheet - toggled
 * by AppHeader's hamburger button, state living in AppLayout - stays the navigation surface below
 * `md`. Renders purely from the menu the login API returned - there is no static menu tree
 * anywhere in this bundle. See the Dynamic menu security rule in CLAUDE.md.
 */
export function SideMenu({ isMobileOpen, onMobileOpenChange }: SideMenuProps) {
  const { t } = useTranslation()
  const { domains, domain, pages, selectDomain } = useSelectedDomain()
  const [isPickerOpen, setPickerOpen] = useState(false)
  const user = useCurrentUser()
  const { logout } = useLogout()

  const initials = getInitials(user?.displayName)

  return (
    <Sheet open={isMobileOpen} onOpenChange={onMobileOpenChange}>
      <SheetContent aria-label={t('common.mainNav', 'Main')} className="w-64 p-0 md:hidden">
        {user && (
          <div className="flex items-center gap-3 border-b border-border p-4 pe-10">
            <Avatar className="size-9 shrink-0">
              <AvatarFallback>{initials ?? <UserIcon className="size-4" />}</AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <Typography variant="body" className="truncate font-semibold">
                {user.displayName}
              </Typography>
              <Typography variant="hint" className="truncate">
                {user.email}
              </Typography>
            </div>
          </div>
        )}
        {/* Radix Dialog only auto-closes on its own trigger/overlay/ESC, not on a NavLink
            click bubbling through its content - close explicitly on any leaf-item navigation
            so the drawer doesn't linger open over the page that just navigated behind it. */}
        <ScrollArea
          className="h-full flex-1 p-2"
          onClick={closeOnLinkClick(() => onMobileOpenChange(false))}
        >
          <MenuList
            items={pages}
            heading={domain ? t(domain.labelKey) : undefined}
            onChangeDomain={domains.length > 1 ? () => setPickerOpen(true) : undefined}
          />
        </ScrollArea>
        <div className="flex items-center gap-2 border-t border-border p-2">
          <LanguageSwitch />
          {user && (
            <IconButton
              aria-label={t('auth.logout', 'Log out')}
              onClick={() => void logout()}
              className="ms-auto"
            >
              <LogOut className="size-4" />
            </IconButton>
          )}
        </div>
      </SheetContent>
      <DomainPicker
        open={isPickerOpen}
        onOpenChange={setPickerOpen}
        domains={domains}
        selectedId={domain?.id ?? null}
        onSelect={selectDomain}
      />
    </Sheet>
  )
}
