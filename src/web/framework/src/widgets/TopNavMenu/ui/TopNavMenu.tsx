import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useDispatch } from 'react-redux'
import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import {
  ChevronsDown,
  ChevronsLeft,
  ChevronsRight,
  ChevronsUp,
  LayoutPanelLeft,
  LayoutPanelTop,
} from 'lucide-react'
import { useActiveMenuRoute, type MenuNode } from '@/entities/menu'
import {
  DomainPicker,
  signInWelcomeReady,
  useSelectedDomain,
  useSignInWelcome,
} from '@/features/visible-menu'
import { useNavDock } from '@/features/nav-dock'
import { useFocusMode } from '@/features/focus-mode'
import { BrandMark } from '@/entities/branding'
import { cn } from '@/shared/lib'
import { useHoverIntent } from '../lib/useHoverIntent'
import { findActiveAreaId } from '../lib/activeArea'
import { useNavDrag, type NavDragPreview, type NavDropResult } from '../lib/useNavDrag'
import { NAV_MEASURE_ATTR, useNavOverflow } from '../lib/useNavOverflow'
import { areaClass } from '../lib/areaClass'
import { TopNavItem } from './TopNavItem'
import { TopNavMore, TopNavMoreIcon } from './TopNavMore'
import { SubNavBar } from './SubNavBar'

/** Half of the floating logo's size (size-16 = 64px) - the floating nav is positioned by its logo's
 * centre, so this is the offset from that centre to the logo's edge. */
const FLOATING_LOGO_HALF_PX = 32
/** Gap kept between a floating logo and the header's bottom edge. */
const FLOATING_TOP_GAP_PX = 4
/** The docked nav's gap around its logo (`gap-3`), also kept before the header's controls. */
const DOCKED_GAP_REM = 0.75
/** Room kept on each side of the docked nav for the header's own clusters, at least: the
 * wordmark before it (which truncates below this) and, if wider, the controls after it - the
 * same on both sides, so the logo stays at the header's centre. */
const HEADER_SIDE_MIN_REM = 12

/** The measuring row draws each label from its `data-label` (CSS `attr()`), so it lays out like
 * the real item without putting the text in the DOM a second time. */
const MEASURE_LABEL = 'before:content-[attr(data-label)]'

function remToPx(rem: number) {
  return rem * (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16)
}

interface FloatingAnchor {
  /** CSS lengths of the logo's centre. */
  left: string
  top: string
  /** The logo sits on the screen's right half - the page names extend leftwards from it (or, in a
   * column, the column aligns to its right edge); on the left half, the mirror image. */
  logoRight: boolean
  /** The logo sits on the screen's lower half - a vertical column of page names stacks above it
   * rather than below. Only affects the vertical layout. */
  logoBottom: boolean
}

function anchorFromPreview(preview: NavDragPreview): FloatingAnchor {
  const centreX = preview.left + preview.width / 2
  const centreY = preview.top + preview.height / 2
  return {
    left: `${centreX}px`,
    top: `${centreY}px`,
    logoRight: centreX >= window.innerWidth / 2,
    logoBottom: centreY >= window.innerHeight / 2,
  }
}

/** Pulls the cluster so the logo's centre (not the cluster's corner) lands on the anchor. */
function floatingStyle({ left, top, logoRight, logoBottom }: FloatingAnchor, vertical: boolean) {
  const edge = (atEnd: boolean) =>
    atEnd ? `calc(-100% + ${FLOATING_LOGO_HALF_PX}px)` : `-${FLOATING_LOGO_HALF_PX}px`
  const translateY = vertical ? edge(logoBottom) : '-50%'
  return { left, top, translate: `${edge(logoRight)} ${translateY}` } satisfies CSSProperties
}

/** Icon for the collapse toggle: points towards the logo while the names show (they fold into
 * it), away from it once collapsed (they unfold from it). */
function collapseIcon(anchor: FloatingAnchor, vertical: boolean, isCollapsed: boolean) {
  const iconClass = 'size-4'
  if (vertical) {
    return anchor.logoBottom === isCollapsed ? (
      <ChevronsUp className={iconClass} />
    ) : (
      <ChevronsDown className={iconClass} />
    )
  }
  return anchor.logoRight === isCollapsed ? (
    <ChevronsLeft className={iconClass} />
  ) : (
    <ChevronsRight className={iconClass} />
  )
}

/**
 * After a fresh sign-in, opens the domain picker (when there are domains to pick from), then
 * tells the application it is open - from the commit after the picker mounted, so whatever the
 * application opens over it (its assistant) is the later, upper dialog.
 */
function useSignInWelcomePicker(
  hasPicker: boolean,
  isPickerOpen: boolean,
  setPickerOpen: (open: boolean) => void,
) {
  const welcome = useSignInWelcome()
  const dispatch = useDispatch()
  useEffect(() => {
    if (welcome !== 'pending') return
    if (!hasPicker) dispatch(signInWelcomeReady())
    else if (isPickerOpen) dispatch(signInWelcomeReady())
    else setPickerOpen(true)
  }, [welcome, hasPicker, isPickerOpen, setPickerOpen, dispatch])
}

/**
 * The horizontal primary nav (V1.18.0). Renders purely from the login API's menu - see the
 * Dynamic menu security rule in CLAUDE.md. When that menu is domain-shaped (see isDomainMenu),
 * clicking the centre logo opens a radial DomainPicker and the pages shown are the selected
 * domain's; otherwise the depth-0 nodes are the pages. Docked, pages split around the logo in the
 * header; the active one is marked by an underline in `--top-nav-active-indicator`. Pages that
 * don't fit beside the logo (keeping room for the header's wordmark and controls) go into a "More"
 * menu, the last item after the logo (useNavOverflow). A group page's
 * children show as a hover/focus-revealed submenu bar; a depth-2+ node renders as a DropdownMenu.
 *
 * The logo is the drag handle: press it and move past a few px and the nav lifts out of the
 * header and can be dropped anywhere on the page. Floating, the logo stays where it was dropped
 * and the page names (with their icons) extend from it towards the middle of the screen on a
 * translucent header-styled bar - as a row, or as a column (the layout button on the bar's outer
 * edge switches between the two); a toggle next to the logo hides/shows the names. Dragging it
 * back over the header docks it again. Position, orientation, collapsed state and domain persist
 * (features/nav-dock, features/visible-menu).
 */
export function TopNavMenu() {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const { domains, domain, pages, selectDomain } = useSelectedDomain()
  const { dock, dockToHeader, floatAt, toggleCollapsed, toggleOrientation } = useNavDock()
  const { isActive: isFocusMode } = useFocusMode()
  const activeRoute = useActiveMenuRoute()
  const navRef = useRef<HTMLElement>(null)
  const logoRef = useRef<HTMLElement>(null)
  const measureRef = useRef<HTMLDivElement>(null)
  const [isPickerOpen, setPickerOpen] = useState(false)
  useSignInWelcomePicker(domains.length > 0, isPickerOpen, setPickerOpen)

  const { openAreaId, openArea, closeArea, scheduleClose, cancelClose } = useHoverIntent()

  const getHeaderRect = useCallback(() => {
    const nav = navRef.current
    return (nav?.closest('header') ?? nav)?.getBoundingClientRect() ?? null
  }, [])
  // Whatever handle is pressed, the logo is what's positioned - the drag tracks its rect.
  const getSourceRect = useCallback(() => logoRef.current?.getBoundingClientRect() ?? null, [])
  const onDrop = useCallback(
    ({ left, top, width, height, overHeader }: NavDropResult) => {
      if (overHeader) {
        dockToHeader()
        return
      }
      const minCentreY =
        (getHeaderRect()?.bottom ?? 0) + FLOATING_LOGO_HALF_PX + FLOATING_TOP_GAP_PX
      const centreX = left + width / 2
      const centreY = Math.max(top + height / 2, minCentreY)
      floatAt(centreX / window.innerWidth, centreY / window.innerHeight)
    },
    [dockToHeader, floatAt, getHeaderRect],
  )
  const { preview, onPointerDown, onClickCapture } = useNavDrag({
    getHeaderRect,
    getSourceRect,
    onDrop,
  })

  const activeAreaId = useMemo(() => findActiveAreaId(pages, activeRoute), [pages, activeRoute])
  // A `submenu: 'sidebar'` group's pages are in SectionRail down the screen's edge, never a
  // submenu bar - its nav item is a link to its first page (see TopNavItem).
  const openArea_ =
    pages.find((area) => area.id === openAreaId && area.submenu !== 'sidebar') ?? null
  const isDocked = dock.mode === 'header' && !preview
  const isCollapsed = !preview && dock.mode === 'floating' && dock.collapsed
  // A drag keeps a floating nav's orientation; lifting it out of the header starts as a row.
  const isVertical = dock.mode === 'floating' && dock.vertical
  // Focus mode collapses the header and hands navigation to FloatingNavMenu - a floating nav
  // would otherwise linger over the page on its own.
  const isHiddenByFocusMode = !isDocked && isFocusMode

  // Docked, the pages that don't fit in the header go into a "More" menu, the last entry after
  // the logo. The header's controls sit in its `data-header-end` cluster (widgets/AppHeader).
  const getSideWidth = useCallback(() => {
    const header = navRef.current?.closest('header')
    const headerWidth = header?.getBoundingClientRect().width ?? 0
    if (!header || headerWidth === 0) return null
    const controls = header.querySelector('[data-header-end]')?.getBoundingClientRect().width ?? 0
    const gap = remToPx(DOCKED_GAP_REM)
    // offsetWidth: the logo's hover scale is a transform, not its layout size
    const logoWidth = logoRef.current?.offsetWidth ?? 0
    return (
      headerWidth / 2 - logoWidth / 2 - 2 * gap - Math.max(controls, remToPx(HEADER_SIDE_MIN_REM))
    )
  }, [])
  const visibleCount = useNavOverflow({
    enabled: isDocked,
    pageCount: pages.length,
    measureRef,
    getSideWidth,
    labelsKey: i18n.language,
  })
  const shownAreas = pages.slice(0, visibleCount)
  const moreAreas = pages.slice(visibleCount)

  // An odd page out goes to the logo's right (end) side; "More" counts as the last page.
  const half = Math.floor((shownAreas.length + (moreAreas.length > 0 ? 1 : 0)) / 2)
  const leftAreas = shownAreas.slice(0, half)
  const rightAreas = shownAreas.slice(half)

  // Close the submenu on navigation, on a domain switch, when the nav moves between the header
  // and the page, and when its page names collapse.
  useEffect(() => {
    closeArea()
  }, [pathname, isDocked, isCollapsed, isVertical, domain, closeArea])

  // Escape and outside-click both close an open submenu, mirroring FloatingNavMenu's own pattern.
  // The floating nav renders inside this <nav>, so one containment check covers both places.
  useEffect(() => {
    if (!openAreaId) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') closeArea()
    }
    function onPointerDown(event: PointerEvent) {
      if (navRef.current && !navRef.current.contains(event.target as Node)) closeArea()
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [openAreaId, closeArea])

  // `onActivate` only ever fires from TopNavItem's group-button branch (its route-link branch
  // navigates on its own) - so it only ever needs to open the submenu, never navigate. Always
  // OPENS (never toggle-closes): a real pointer click fires `pointerenter` immediately before
  // `click`, so hover has already opened this area by the time the click handler runs. Closing
  // stays Escape/outside-click/pointer-leave's own delay/navigation - see useHoverIntent.
  function renderAreas(list: MenuNode[], withIcon: boolean, vertical = false) {
    return list.map((area) => (
      <TopNavItem
        key={area.id}
        node={area}
        isActive={area.id === activeAreaId}
        isOpen={area.id === openAreaId}
        onActivate={() => openArea(area.id)}
        onPointerEnter={() => openArea(area.id)}
        onFocus={() => openArea(area.id)}
        withIcon={withIcon}
        vertical={vertical}
      />
    ))
  }

  // Docked or as a row, a submenu opens under the nav; beside a column, it opens towards the
  // screen's middle (the column hugs the logo's side).
  let subNavPlacement: 'below' | 'left' | 'right' = 'below'
  if (!isDocked && isVertical && dock.mode === 'floating') {
    subNavPlacement = dock.x >= 0.5 ? 'left' : 'right'
  }
  const subNav = !preview && openArea_ && (
    <SubNavBar
      placement={subNavPlacement}
      area={openArea_}
      activeRoute={activeRoute}
      onNavigate={closeArea}
      onPointerEnter={cancelClose}
      onPointerLeave={scheduleClose}
    />
  )

  const dragHandleProps = {
    onPointerDown,
    onClickCapture,
    // The browser's native image/link dragging would otherwise steal the gesture.
    onDragStart: (event: { preventDefault: () => void }) => event.preventDefault(),
  }
  const moveHint = t('topNav.dragToMove', 'Drag to move the navigation')

  // The logo: drag handle for the whole nav, and (with domains) the domain picker's trigger.
  // Docked, it straddles the header's bottom edge per the finalized design; floating, it's larger
  // and ringed in the accent colour, at the bar's end. The brand SVG is a solid disk with the V +
  // dot knocked out, so the navy background shows through as the glyph.
  const logoClassName = cn(
    'group relative z-50 flex shrink-0 touch-none select-none items-center justify-center overflow-hidden rounded-full',
    'bg-[var(--top-nav-logo-bg)] transition-all duration-300',
    isDocked
      ? 'size-10 translate-y-[calc(var(--layout-header-height)*0.3)] shadow-md hover:scale-110'
      : [
          // The old focus-mode trigger's shape, in the accent green: navy disk, inset mark,
          // translucent ring that brightens and glows on hover.
          'size-16 border-2 border-[var(--top-nav-floating-logo-ring)] shadow-[var(--top-nav-floating-logo-shadow)]',
          'hover:border-[var(--top-nav-floating-logo-ring-hover)] hover:shadow-[var(--top-nav-floating-logo-glow)]',
        ],
    preview ? 'cursor-grabbing' : 'cursor-grab',
  )
  const logoMarkClass = isDocked
    ? 'size-full'
    : 'size-10 transition-transform duration-500 ease-out group-hover:scale-110'
  const logo =
    domains.length > 0 ? (
      <button
        ref={(element) => {
          logoRef.current = element
        }}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isPickerOpen}
        aria-label={t('topNav.chooseDomain', 'Choose domain')}
        title={`${t('topNav.chooseDomain', 'Choose domain')} - ${moveHint}`}
        onClick={() => setPickerOpen(true)}
        data-testid="top-nav-logo"
        className={logoClassName}
        {...dragHandleProps}
      >
        <BrandMark className={logoMarkClass} />
      </button>
    ) : (
      <span
        ref={(element) => {
          logoRef.current = element
        }}
        title={moveHint}
        data-testid="top-nav-logo"
        className={logoClassName}
        {...dragHandleProps}
      >
        <BrandMark className={logoMarkClass} />
      </span>
    )

  let floating = null
  const anchor = preview
    ? anchorFromPreview(preview)
    : dock.mode === 'floating'
      ? {
          left: `${dock.x * 100}%`,
          top: `${dock.y * 100}%`,
          logoRight: dock.x >= 0.5,
          logoBottom: dock.y >= 0.5,
        }
      : null
  if (!isDocked && !isHiddenByFocusMode && anchor) {
    const { logoRight, logoBottom } = anchor
    const collapseLabel = isCollapsed
      ? t('topNav.showPages', 'Show page names')
      : t('topNav.hidePages', 'Hide page names')
    const orientationLabel = isVertical
      ? t('topNav.layoutHorizontal', 'Show pages in a row')
      : t('topNav.layoutVertical', 'Show pages in a column')
    const controlClass = cn(
      'flex shrink-0 cursor-pointer items-center justify-center text-[var(--top-nav-fg-dim)] transition-colors',
      'hover:text-[var(--top-nav-fg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--top-nav-active-indicator)]',
    )
    // Replaces the old drag grip on the bar's outer edge (the logo alone is the drag handle now).
    const orientationToggle = (
      <button
        key="orientation"
        type="button"
        aria-label={orientationLabel}
        title={orientationLabel}
        aria-pressed={isVertical}
        onClick={toggleOrientation}
        className={cn(
          controlClass,
          'm-2 size-7 border border-[var(--top-nav-floating-border)]',
          isVertical && 'self-start',
        )}
      >
        {isVertical ? (
          <LayoutPanelTop className="size-4" />
        ) : (
          <LayoutPanelLeft className="size-4" />
        )}
      </button>
    )
    const pagesList = (
      <div
        key="pages"
        dir={i18n.dir()}
        className={cn('flex', isVertical ? 'flex-col pb-2' : 'h-full items-center')}
      >
        {renderAreas(pages, true, isVertical)}
      </div>
    )
    // The layout button sits on the bar's outer edge, away from the logo: first in a column
    // (its top, as in the design) and at the far end of a row.
    const outerFirst = isVertical || logoRight
    const bar = !isCollapsed && pages.length > 0 && (
      <div
        data-testid="top-nav-floating-bar"
        className={cn(
          'relative flex',
          isVertical ? 'flex-col' : 'h-[var(--layout-header-height)] items-center',
          'border border-[var(--top-nav-floating-border)] bg-[var(--top-nav-floating-bg)]',
          'shadow-[0_12px_32px_rgba(0,0,0,0.45)] backdrop-blur-md',
          'animate-in fade-in-0 duration-150',
        )}
      >
        {outerFirst ? [orientationToggle, pagesList] : [pagesList, orientationToggle]}
        {subNav}
      </div>
    )
    const collapseToggle = pages.length > 0 && !preview && (
      <button
        type="button"
        aria-label={collapseLabel}
        title={collapseLabel}
        aria-expanded={!isCollapsed}
        onClick={toggleCollapsed}
        className={cn(
          controlClass,
          'size-8 border border-[var(--top-nav-floating-border)] bg-[var(--top-nav-floating-bg)] backdrop-blur-md',
        )}
      >
        {collapseIcon(anchor, isVertical, isCollapsed)}
      </button>
    )
    // Row: [bar][toggle][logo] or mirrored. Column: the bar stacks above the logo when the logo is
    // on the lower half, below it otherwise, aligned to the logo's side of the screen.
    const logoLast = isVertical ? logoBottom : logoRight
    floating = (
      // Laid out physically (dir="ltr") so "logo on the right" means the right in Arabic too;
      // the page names inside keep the document's own reading direction.
      <div
        dir="ltr"
        data-testid="top-nav-floating"
        className={cn(
          'fixed z-40 flex gap-2',
          isVertical ? ['flex-col', logoRight ? 'items-end' : 'items-start'] : 'items-center',
          preview && 'opacity-95',
        )}
        style={floatingStyle(anchor, isVertical)}
      >
        {logoLast ? (
          <>
            {bar}
            {collapseToggle}
            {logo}
          </>
        ) : (
          <>
            {logo}
            {collapseToggle}
            {bar}
          </>
        )}
      </div>
    )
  }

  return (
    // Docked, the logo and pages are laid out in the header's centre track; floating, they're a
    // fixed-position child of this same <nav> (so the "Main" landmark and the submenu's
    // outside-click check cover them wherever they are) and the header keeps an empty centre.
    <nav
      ref={navRef}
      aria-label={t('common.mainNav', 'Main')}
      className="relative h-[var(--layout-header-height)]"
    >
      {isDocked && (
        // 1fr/auto/1fr grid: the two page groups get equal-width tracks whatever their content,
        // so the logo sits at the exact centre even when the split is uneven.
        <div className="relative grid h-[var(--layout-header-height)] grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex h-full items-center justify-end">
            {renderAreas(leftAreas, false)}
          </div>
          {logo}
          <div className="flex h-full items-center justify-start">
            {renderAreas(rightAreas, false)}
            {moreAreas.length > 0 && (
              <TopNavMore
                areas={moreAreas}
                activeAreaId={activeAreaId}
                onPointerEnter={closeArea}
              />
            )}
          </div>
          {subNav}
          {/* Every page's label and the "More" button, laid out but never shown, so
              useNavOverflow can tell how many fit - clipped to the nav, so it never scrolls. */}
          <div
            aria-hidden="true"
            className="pointer-events-none invisible absolute inset-0 overflow-hidden"
          >
            <div ref={measureRef} className="flex w-max">
              {pages.map((area) => (
                <span
                  key={area.id}
                  {...{ [NAV_MEASURE_ATTR]: 'item' }}
                  data-label={t(area.labelKey)}
                  className={cn(areaClass(false), MEASURE_LABEL)}
                />
              ))}
              <span
                {...{ [NAV_MEASURE_ATTR]: 'more' }}
                data-label={t('topNav.more', 'More')}
                className={cn(areaClass(false), MEASURE_LABEL)}
              >
                <TopNavMoreIcon />
              </span>
            </div>
          </div>
        </div>
      )}
      {floating}
      {preview && (
        // The whole header is the dock-back drop zone while a drag is in flight.
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none fixed inset-x-0 top-0 z-30 h-[var(--layout-header-height)]',
            'outline-dashed outline-2 -outline-offset-2 outline-[var(--top-nav-dropzone)]',
            preview.overHeader && 'bg-[var(--top-nav-dropzone-bg)]',
          )}
        />
      )}
      <DomainPicker
        open={isPickerOpen}
        onOpenChange={setPickerOpen}
        domains={domains}
        selectedId={domain?.id ?? null}
        onSelect={selectDomain}
      />
    </nav>
  )
}
