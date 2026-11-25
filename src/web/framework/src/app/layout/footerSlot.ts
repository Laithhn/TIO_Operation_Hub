import { useSyncExternalStore } from 'react'

/**
 * Where AppFooter shows. RootLayout still mounts it exactly once (the Footer hard rule), but an
 * AppLayout on screen offers a slot at the foot of its content column, beside the sidebar, and
 * RootLayout portals the footer into it - so the sidebar runs down to the screen's foot and the
 * footer belongs to the page. With no slot (login, the boot skeleton) it stays across the bottom.
 */
let slot: HTMLElement | null = null
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A ref callback for the element that should hold the footer (null on unmount). */
export function setFooterSlot(element: HTMLElement | null) {
  if (slot === element) return
  slot = element
  listeners.forEach((listener) => listener())
}

/** The element holding the footer, if a layout offers one. */
export function useFooterSlot() {
  return useSyncExternalStore(
    subscribe,
    () => slot,
    () => null,
  )
}
