import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Bell, Menu, Search } from 'lucide-react'
import {
  Divider,
  IconButton,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Typography,
} from '@/shared/ui'
import { brand } from '@/shared/config'
import { useSelectedDomain } from '@/features/visible-menu'
import { useBranding } from '@/entities/branding'
import { AccountMenu } from './AccountMenu'

/** "ViTIP" plus the selected domain's name (e.g. "ViTIP Monitoring") when the menu is
 * domain-shaped - the header's only "where am I" cue now that the breadcrumb strip is gone. Falls
 * back to the fixed brand accent ("One") for a plain menu. The brand name is single-sourced from
 * shared/config's brand; the domain name is the menu's i18n label. */
function Wordmark() {
  const { t } = useTranslation()
  const { domain } = useSelectedDomain()
  // An organisation's published brand names the header in place of the product.
  const branding = useBranding()
  // "VITIP" is uppercased by CSS only (the DOM keeps "ViTIP", so screen readers and text queries
  // see the real word); the domain name keeps the case it's written in.
  return (
    // The domain name reads as a second word of the header's title, set off by a hairline rule
    // rather than boxed in a tag - both on the header's own off-white.
    <span className="flex min-w-0 items-center gap-3 text-[var(--header-fg)]">
      <span className="truncate font-bold uppercase tracking-[0.2em]">
        {branding?.name ?? brand.wordmark.name}
      </span>
      <Divider orientation="vertical" className="h-5 shrink-0 bg-[var(--header-fg-secondary)]" />
      {/* truncates rather than overflowing into the header's controls on a phone */}
      <span className="min-w-0 truncate font-semibold">
        {domain ? t(domain.labelKey) : brand.wordmark.accent}
      </span>
    </span>
  )
}

export interface AppHeaderProps {
  onMenuButtonClick: () => void
  /** The top nav (widgets/TopNavMenu), injected by AppLayout rather than imported directly here -
   * a widget can't cross-import a sibling widget under FSD's layer-direction rule, the same
   * reason `breadcrumbs` below is a slot instead of an import of widgets/Breadcrumbs. */
  nav: ReactNode
}

export function AppHeader({ onMenuButtonClick, nav }: Readonly<AppHeaderProps>) {
  const { t } = useTranslation()
  return (
    // A 1fr/auto/1fr grid, not a flex row: the start (wordmark) and end (controls) clusters differ
    // in width, so a flex-1 middle slot would centre the nav between them rather than on the
    // viewport - the design's vitronic mark has to sit at the exact centre of the header.
    <header className="grid h-[var(--layout-header-height)] shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-[var(--header-bg)] text-[var(--header-fg)]">
      <div className="flex h-full min-w-0 max-w-full items-center gap-3 justify-self-start ps-4">
        <IconButton
          aria-label={t('header.openMenu', 'Open menu')}
          onClick={onMenuButtonClick}
          className="text-[var(--header-fg)]/70 hover:bg-white/10 hover:text-[var(--header-fg)] md:hidden"
        >
          <Menu />
        </IconButton>
        <Wordmark />
      </div>
      {/* Desktop-only, like the sidebar it replaced - a horizontal nav can't fit the 360-390px
          responsive floor, so the mobile Sheet drawer (SideMenu) is the nav surface below md. */}
      <div className="hidden min-w-0 md:flex">{nav}</div>
      {/* `data-header-end`: TopNavMenu keeps this cluster's width free on each side of the logo. */}
      <div
        data-header-end
        className="col-start-3 flex min-w-0 items-center gap-2 justify-self-end pe-4"
      >
        {/* Search - takes the old fullscreen/focus-mode toggle's place. No search backend yet, so
            it opens a popover saying so (same pattern as notifications); the popover's content
            is what a real search box replaces. */}
        <Popover>
          <PopoverTrigger asChild>
            <IconButton
              aria-label={t('header.search', 'Search')}
              className="text-[var(--header-fg)]/70 hover:bg-white/10 hover:text-[var(--header-fg)]"
            >
              <Search />
            </IconButton>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <Typography variant="hint">
              {t('header.searchUnavailable', 'Search is not available yet')}
            </Typography>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <IconButton
              aria-label={t('header.notifications', 'Notifications')}
              className="text-[var(--header-fg)]/70 hover:bg-white/10 hover:text-[var(--header-fg)]"
            >
              <Bell />
            </IconButton>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-64">
            <Typography variant="hint">
              {t('header.noNotifications', 'No notifications')}
            </Typography>
          </PopoverContent>
        </Popover>
        {/* Theme, language and Log out - one popup on the avatar, on every screen size. */}
        <AccountMenu />
      </div>
    </header>
  )
}
