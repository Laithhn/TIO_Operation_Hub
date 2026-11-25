import { cn } from '@/shared/lib'

/** Full-header-height area. The active one is marked by an impulse-green underline along the
 * header's bottom edge (not a filled block), matching the dimmed/bright text treatment of
 * SubNavBar's items. */
export function areaClass(isActive: boolean, vertical = false): string {
  return cn(
    'relative flex items-center gap-2 whitespace-nowrap px-5 text-sm font-medium transition-colors duration-150',
    // In a column (the floating nav's vertical layout) each item is a full-width row.
    vertical ? 'h-11 w-full justify-start' : 'h-[var(--layout-header-height)]',
    isActive
      ? 'text-[var(--top-nav-fg)] after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-[var(--top-nav-active-indicator)]'
      : 'text-[var(--top-nav-fg-dim)] hover:text-[var(--top-nav-fg)]',
  )
}
