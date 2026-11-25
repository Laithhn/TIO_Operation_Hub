import type { MouseEvent } from 'react'

/** Radix only closes a Popover/Dialog/Sheet on its own trigger/overlay/ESC, not on a nav `<Link>`
 * click bubbling through its content - attach this to the surface's list container `onClick` so
 * navigating actually dismisses it, instead of leaving it open over the page that just navigated
 * behind it. */
export function closeOnLinkClick(close: () => void) {
  return (event: MouseEvent<HTMLElement>) => {
    if ((event.target as HTMLElement).closest('a')) {
      close()
    }
  }
}
