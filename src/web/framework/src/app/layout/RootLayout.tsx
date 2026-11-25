import { createPortal } from 'react-dom'
import { Outlet } from 'react-router'
import { AppFooter } from '@/widgets/AppFooter'
import { useFocusMode } from '@/features/focus-mode'
import { cn } from '@/shared/lib'
import { useFooterSlot } from './footerSlot'

/**
 * Wraps every top-level route (login, authenticated shell, 404) so
 * AppFooter renders app-wide from a single mount point instead of being
 * duplicated into each page/skeleton - see CLAUDE.md's Footer hard rule.
 * Child routes fill the `flex-1` wrapper (via their own `h-full`/`min-h-full`,
 * not `h-dvh`/`min-h-dvh`, which would double-count this row's own height).
 *
 * Pinned to exactly `h-dvh` (not `min-h-dvh`) with `overflow-hidden` so this
 * shell never grows taller than the viewport - that's what previously let the
 * whole page (header/sidebar/footer included) scroll as one block instead of
 * scrolling only the inner content area. Scrolling now happens deeper, inside
 * AppLayout's `main` (already `overflow-auto`), so the header/sidebar/footer
 * stay fixed in place.
 */
export function RootLayout() {
  const { isActive: isFocusMode } = useFocusMode()

  // Chromeless no longer collapses the footer (V1.18.0 - see the `chromeless` redefinition in
  // docs/decisions/top-nav-shell-over-sidebar.md): it now means "content is full-bleed", and the
  // finalized design keeps the whole chrome, footer included, over a full-bleed page. Only focus
  // mode still collapses it - AppFooter stays mounted (still the app's single mount point per the
  // Footer hard rule), just visually collapsed to zero height.
  const footerSlot = useFooterSlot()
  // Same overflow-hidden + fixed-inner-height + animated-container-height trick as AppLayout's
  // header wrapper - AppFooter stays mounted while visually hidden, so focus mode can be
  // entered/exited from any route.
  const footer = (
    <div
      className={cn(
        'shrink-0 overflow-hidden transition-[height] duration-200 ease-linear',
        isFocusMode ? 'h-0' : 'h-[var(--layout-footer-height)]',
      )}
    >
      <AppFooter />
    </div>
  )

  // Inside the authenticated shell the footer sits under the page, beside the sidebar
  // (AppLayout's footer slot - see footerSlot.ts); elsewhere across the bottom.
  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <Outlet />
      </div>
      {footerSlot ? createPortal(footer, footerSlot) : footer}
    </div>
  )
}
