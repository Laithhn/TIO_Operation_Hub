import { useLayoutEffect, useRef } from 'react'

const STORAGE_PREFIX = 'vitip-scroll:'
const WRITE_DEBOUNCE_MS = 100

function readStoredScrollTop(key: string): number {
  try {
    const stored = window.sessionStorage.getItem(STORAGE_PREFIX + key)
    const parsed = stored === null ? NaN : Number(stored)
    return Number.isFinite(parsed) ? parsed : 0
  } catch {
    return 0
  }
}

function writeStoredScrollTop(key: string, value: number): void {
  try {
    window.sessionStorage.setItem(STORAGE_PREFIX + key, String(value))
  } catch {
    // sessionStorage may be blocked (private browsing) - losing scroll restoration is fine.
  }
}

/**
 * Restores a scrollable container's scroll position across navigation, keyed by `key` (typically
 * the route pathname) - ported from VtWebGuiFramework's `Scrolling` component, whose Article
 * content mode restores scroll position keyed by a caller id.
 *
 * react-router's own `<ScrollRestoration>` only covers **window** scroll, and this framework's
 * shell never scrolls the window at all - `RootLayout` pins `h-dvh overflow-hidden` (see
 * CLAUDE.md's Footer section) and the actual scrolling happens inside `AppLayout`'s `<main
 * className="overflow-auto">`, a container. This hook is what covers that case.
 *
 * Attach the returned ref to the scrollable element. Position is persisted to `sessionStorage`
 * continuously while the user scrolls (debounced), not captured on navigation itself - by the
 * time any effect for the *next* key could run, the container's children (and therefore its
 * `scrollTop`) already belong to the new page, so there is nothing meaningful left to read at
 * that point. Restoration runs in a layout effect, before paint, so the jump to the remembered
 * position never flashes the top of the page first.
 */
export function useScrollRestoration<T extends HTMLElement>(key: string) {
  const elementRef = useRef<T>(null)

  useLayoutEffect(() => {
    const element = elementRef.current
    if (!element) return

    element.scrollTop = readStoredScrollTop(key)

    let timeoutId: ReturnType<typeof setTimeout> | undefined
    const handleScroll = () => {
      clearTimeout(timeoutId)
      timeoutId = setTimeout(() => writeStoredScrollTop(key, element.scrollTop), WRITE_DEBOUNCE_MS)
    }
    element.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      clearTimeout(timeoutId)
      element.removeEventListener('scroll', handleScroll)
    }
  }, [key])

  return elementRef
}
