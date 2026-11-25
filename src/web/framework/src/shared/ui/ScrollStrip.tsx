import * as React from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/shared/lib'
import { IconButton } from './IconButton'

export interface ScrollStripProps {
  children: React.ReactNode
  /** Accessible label for the previous-page button. */
  previousLabel: string
  /** Accessible label for the next-page button. */
  nextLabel: string
  /** Builds the accessible name for each page dot ("page X of Y") - kept as a caller-supplied
   * render function rather than a hardcoded string so this component carries no i18n dependency
   * itself (shared/ui stays copy-free). Nothing renders this text visibly; it only labels each
   * dot for assistive tech. */
  renderPageLabel: (current: number, total: number) => string
  className?: string
}

interface PageState {
  current: number
  total: number
}

/**
 * A horizontal, scroll-snap strip of cards with round primary prev/next arrows and a row of page
 * dots. Reach for this anywhere a page needs to browse an unbounded row of cards instead of
 * re-rolling the arrow/scroll-position math per page. The track hides its native scrollbar - the
 * arrows and dots are the intended affordance, not a visible scrollbar.
 *
 * Arrows and dots only render once content actually overflows one page - `clientWidth`/
 * `scrollWidth` both read 0 in jsdom, so a test asserting single-page content needs no special
 * handling, but a test asserting the paging path itself must stub both properties.
 */
export function ScrollStrip({
  children,
  previousLabel,
  nextLabel,
  renderPageLabel,
  className,
}: Readonly<ScrollStripProps>) {
  const trackRef = React.useRef<HTMLDivElement>(null)
  const [page, setPage] = React.useState<PageState>({ current: 1, total: 1 })

  const updatePage = React.useCallback(() => {
    const track = trackRef.current
    if (!track || track.clientWidth === 0) return
    const total = Math.max(1, Math.ceil(track.scrollWidth / track.clientWidth))
    // scrollLeft runs negative in RTL (Chrome/Firefox), so abs() is required to land on the same
    // 1-based page number regardless of writing direction.
    const scrollLeft = Math.abs(track.scrollLeft)
    // The browser clamps scrollLeft to (scrollWidth - clientWidth) once scrolled fully to the
    // end - when the content doesn't divide evenly into whole clientWidth-sized pages (e.g. 3
    // cards that overflow by less than one full page), that clamped value is short of what
    // round()-ing by clientWidth would expect, under-reporting the page number and leaving
    // "Previous" stuck disabled even though the track is visibly scrolled to its right edge.
    // Snapping to the last page once within 1px of the max scroll position covers that case.
    const maxScrollLeft = Math.max(0, track.scrollWidth - track.clientWidth)
    const current =
      scrollLeft >= maxScrollLeft - 1
        ? total
        : Math.min(total, Math.round(scrollLeft / track.clientWidth) + 1)
    setPage({ current, total })
  }, [])

  React.useEffect(() => {
    const track = trackRef.current
    if (!track) return undefined

    updatePage()
    const resizeObserver = new ResizeObserver(updatePage)
    resizeObserver.observe(track)
    track.addEventListener('scroll', updatePage, { passive: true })

    return () => {
      resizeObserver.disconnect()
      track.removeEventListener('scroll', updatePage)
    }
  }, [updatePage, children])

  // Reads the DOM's own resolved direction (inherited from <html dir>) rather than this app's own
  // RTL hook - shared/ui has no existing dependency on the i18n layer (this component's
  // copy-free-by-design props are the same principle) and this keeps it that way. Shared by
  // scrollByPage/scrollToPage so both move in the same direction.
  const ltrSign = (track: HTMLDivElement) => (getComputedStyle(track).direction === 'rtl' ? -1 : 1)

  const scrollByPage = (direction: 1 | -1) => {
    const track = trackRef.current
    if (!track) return
    // Optional call - jsdom (the test DOM) doesn't implement scrollBy on every version, unlike
    // scrollIntoView/ResizeObserver which src/test/setup.ts stubs globally.
    track.scrollBy?.({ left: ltrSign(track) * direction * track.clientWidth, behavior: 'smooth' })
  }

  const scrollToPage = (index: number) => {
    const track = trackRef.current
    if (!track) return
    // Optional call - same jsdom rationale as scrollBy above.
    track.scrollTo?.({ left: ltrSign(track) * index * track.clientWidth, behavior: 'smooth' })
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center gap-2">
        {page.total > 1 && (
          <IconButton
            aria-label={previousLabel}
            size="sm"
            variant="primary"
            className="flex-none rounded-full shadow-sm"
            onClick={() => scrollByPage(-1)}
            disabled={page.current <= 1}
          >
            <ChevronLeft className="size-4 rtl:rotate-180" />
          </IconButton>
        )}
        <div
          ref={trackRef}
          // Native scrollbar hidden (both properties needed - scrollbar-width covers
          // Firefox/Chromium 121+, the webkit pseudo covers older engines) - the round arrows and
          // page dots below are the intended scroll affordance now, not a visible scrollbar.
          className="flex flex-1 snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {React.Children.map(children, (child) => (
            <div className="snap-start shrink-0">{child}</div>
          ))}
        </div>
        {page.total > 1 && (
          <IconButton
            aria-label={nextLabel}
            size="sm"
            variant="primary"
            className="flex-none rounded-full shadow-sm"
            onClick={() => scrollByPage(1)}
            disabled={page.current >= page.total}
          >
            <ChevronRight className="size-4 rtl:rotate-180" />
          </IconButton>
        )}
      </div>
      {page.total > 1 && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {Array.from({ length: page.total }, (_, index) => {
            const pageNumber = index + 1
            const isActive = pageNumber === page.current
            return (
              <button
                key={pageNumber}
                type="button"
                aria-label={renderPageLabel(pageNumber, page.total)}
                aria-current={isActive}
                onClick={() => scrollToPage(index)}
                className={cn(
                  'h-2 cursor-pointer rounded-full transition-all',
                  isActive
                    ? 'w-5 bg-primary'
                    : 'w-2 bg-muted-foreground/30 hover:bg-muted-foreground/60',
                )}
              />
            )
          })}
        </div>
      )}
    </div>
  )
}
