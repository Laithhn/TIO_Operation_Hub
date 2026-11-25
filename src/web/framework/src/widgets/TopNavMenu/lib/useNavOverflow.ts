import { useLayoutEffect, useState, type RefObject } from 'react'
import { fitAreas } from './fitAreas'

/** Marks the hidden measuring row's entries: one `item` per page, in menu order, and the `more`
 * button. */
export const NAV_MEASURE_ATTR = 'data-nav-measure'

const width = (element: Element) => element.getBoundingClientRect().width

interface NavOverflowOptions {
  /** Off while the nav floats - a floating bar shows every page. */
  enabled: boolean
  pageCount: number
  /** The hidden row holding every page's label and the "More" button, measured for their widths. */
  measureRef: RefObject<HTMLElement | null>
  /** The room on each side of the centre logo, in px - `null` while the header isn't laid out
   * (jsdom, a hidden header), which shows every page. Keep it stable (`useCallback`): a new
   * function re-subscribes the observer. */
  getSideWidth: () => number | null
  /** Anything that changes the labels' widths without resizing the header (the language). */
  labelsKey: string
}

/**
 * How many of the docked nav's pages fit in the header (`fitAreas`) - recomputed whenever the
 * header or the measured labels change size (a resize, the web font arriving, a language switch).
 * The pages after that count go into the "More" menu.
 */
export function useNavOverflow({
  enabled,
  pageCount,
  measureRef,
  getSideWidth,
  labelsKey,
}: NavOverflowOptions): number {
  const [visibleCount, setVisibleCount] = useState(pageCount)
  useLayoutEffect(() => {
    const row = measureRef.current
    if (!enabled || !row) {
      setVisibleCount(pageCount)
      return
    }
    function update() {
      const sideWidth = getSideWidth()
      if (!row || sideWidth === null) {
        setVisibleCount(pageCount)
        return
      }
      const items = [...row.querySelectorAll(`[${NAV_MEASURE_ATTR}="item"]`)].map(width)
      const more = row.querySelector(`[${NAV_MEASURE_ATTR}="more"]`)
      setVisibleCount(fitAreas(items, more ? width(more) : 0, sideWidth))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(row)
    const header = row.closest('header')
    if (header) observer.observe(header)
    return () => observer.disconnect()
  }, [enabled, pageCount, measureRef, getSideWidth, labelsKey])

  return Math.min(visibleCount, pageCount)
}
