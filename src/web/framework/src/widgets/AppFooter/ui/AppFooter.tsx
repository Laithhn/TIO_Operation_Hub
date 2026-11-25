import { Copyright } from 'lucide-react'
import { brand } from '@/shared/config'
import { useTranslation } from 'react-i18next'
import { useCurrentUser } from '@/entities/user'
import { useBranding } from '@/entities/branding'
import { useFooterStatusSlot } from '../model/footerStatusSlot'

/**
 * App-wide thin footer, mounted once in RootLayout so it renders on every
 * route (login, authenticated shell, 404) rather than being duplicated per
 * page - see CLAUDE.md's Footer hard rule. On the `--footer-*` tokens, which
 * follow the theme (surface/elevated: navy in dark mode, the data tables'
 * pale grey header surface in light mode) - unlike the always-navy header.
 * Layout (the legacy PSOP status bar): company at the
 * start, then - signed in only - the application's status cells
 * (`createFrameworkRouter({ footerStatus })`, filling the middle; a cell can
 * sit at the end), and the product version at the end.
 */
export function AppFooter() {
  const user = useCurrentUser()
  const footerStatus = useFooterStatusSlot()
  // An organisation's published brand: its own footer text, optionally "Powered by" the product.
  const branding = useBranding()
  const { t } = useTranslation()

  return (
    <footer className="flex h-[var(--layout-footer-height)] shrink-0 items-stretch gap-2 bg-[var(--footer-bg)] px-4 text-xs text-[var(--footer-fg)]">
      <div className="flex min-w-0 shrink items-center gap-1.5 pe-2">
        <Copyright className="size-3.5 shrink-0" aria-hidden />
        <span className="truncate">
          {branding?.footerText ?? brand.companyName}
          {branding?.poweredBy &&
            ` · ${t('footer.poweredBy', 'Powered by {{product}}', { product: brand.wordmark.name })}`}
        </span>
      </div>
      {user && footerStatus && <div className="flex min-w-0 flex-1">{footerStatus}</div>}
      <span className="ms-auto flex shrink-0 items-center gap-1.5">
        <span className="hidden text-[var(--footer-fg-secondary)] sm:inline">
          {brand.productName}
        </span>
        <span className="font-semibold">{__APP_VERSION__}</span>
      </span>
    </footer>
  )
}
