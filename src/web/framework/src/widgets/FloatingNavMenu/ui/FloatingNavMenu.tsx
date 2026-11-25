import type { CSSProperties } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useTranslation } from 'react-i18next'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { DynamicIcon, type IconName } from '@/shared/ui'
import { BrandMark } from '@/entities/branding'
import { useMenu, type MenuNode } from '@/entities/menu'
import { usePermissions } from '@/entities/permission'
import { useMenuStyle, type MenuStyle } from '@/features/nav-menu-style'
import { isMenuNodePermitted } from '@/features/visible-menu'

/**
 * The command-center floating navigation menu, ported look/feel/animation-exact
 * from Vitip.One.UI's app/components/layout/floating-nav-menu.tsx with three
 * deliberate differences:
 *
 * 1. It renders PURELY from the login API's menu (useMenu + permission filter),
 *    never a static nav config - see the Dynamic menu security rule in CLAUDE.md.
 * 2. Every color comes from the --floating-nav-* tokens in theme.css (always
 *    dark navy/cyan, like --header-*) instead of hardcoded rgba literals.
 * 3. Transforms/margins are direction-aware (the reference is LTR-only): the
 *    skew/slide directions flip under RTL, margins use marginInlineStart, and
 *    the expanded-mode sub-button keyframes have -rtl variants in theme.css.
 * 4. A full-screen blur/dim scrim renders behind the open menu (and fg tokens
 *    are full off-white, see theme.css) - the reference's translucent buttons
 *    washed out over a busy page like the home map.
 *
 * Mounted by AppLayout in focus mode - it's the app's navigation fallback
 * any time the main menu isn't on screen.
 */

// ── Shared constants (ported verbatim) ──────────────────────────────────────
const MAX_ARC = 80 // px - middle item protrusion (must exceed TRIGGER_W=64)
const BTN_H = 48 // px - button height
const BTN_W = 195 // px - button width
const SUB_INNER_GAP = 12 // px - gap between main and sub button
const TRIGGER_W = 64 // px - trigger circle width
const MENU_PULL_START = TRIGGER_W + 8 // pull menu toward the trigger so arc-0 items align with it

// ── Windowed mode constants ──────────────────────────────────────────────────
const BTN_GAP_W = 18
const VISIBLE = 3
const ARROW_H = 30
const ROW_H_W = BTN_H + BTN_GAP_W
const CLIP_H = VISIBLE * BTN_H + (VISIBLE - 1) * BTN_GAP_W + 8
const SUB_ARROW_MS = SUB_INNER_GAP
const SLIDE = '320ms cubic-bezier(0.4, 0, 0.2, 1)'

// ── Expanded mode constants ──────────────────────────────────────────────────
const BTN_GAP_E = 8

function arc(i: number, total: number): number {
  if (total <= 1) return 0
  return Math.round(MAX_ARC * Math.sin((Math.PI * i) / (total - 1)))
}

/** Cyan glow shorthand over the accent token - keeps box-shadows token-driven. */
function accentGlow(alphaPercent: number): string {
  return `color-mix(in srgb, var(--floating-nav-accent) ${alphaPercent}%, transparent)`
}

interface ArrowBtnProps {
  dir: 'up' | 'down'
  onClick: () => void
  visible: boolean
  isOpen: boolean
  isRtl: boolean
  label: string
  marginStart?: number
}

function ArrowBtn({ dir, onClick, visible, isOpen, isRtl, label, marginStart = 0 }: ArrowBtnProps) {
  const [isHovered, setIsHovered] = useState(false)
  const Icon = dir === 'up' ? ChevronUp : ChevronDown
  const skew = isRtl ? 'skewX(8deg)' : 'skewX(-8deg)'
  const unskew = isRtl ? 'skewX(-8deg)' : 'skewX(8deg)'
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        height: ARROW_H,
        width: BTN_W,
        marginInlineStart: marginStart,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: isOpen && visible ? 1 : 0,
        pointerEvents: isOpen && visible ? 'auto' : 'none',
        transform: skew,
        background: isHovered
          ? 'var(--floating-nav-arrow-surface-hover)'
          : 'var(--floating-nav-arrow-surface)',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: isHovered
          ? 'var(--floating-nav-border-hover)'
          : 'var(--floating-nav-border-soft)',
        borderRadius: 99,
        cursor: 'pointer',
        transition: 'opacity 220ms ease, background 150ms ease, border-color 150ms ease',
      }}
    >
      <Icon
        className="h-4 w-4"
        style={{
          transform: unskew,
          color: 'var(--floating-nav-accent)',
          filter: isHovered
            ? `drop-shadow(0 0 8px ${accentGlow(90)})`
            : `drop-shadow(0 0 5px ${accentGlow(70)})`,
          transition: 'filter 150ms ease',
        }}
      />
    </button>
  )
}

interface MainButtonProps {
  node: MenuNode
  label: string
  index: number
  areaCount: number
  areaActive: boolean
  isOpen: boolean
  menuStyle: MenuStyle
  clampedStart: number
  isRtl: boolean
  onClick: () => void
}

function MainButton({
  node,
  label,
  index,
  areaCount,
  areaActive,
  isOpen,
  menuStyle,
  clampedStart,
  isRtl,
  onClick,
}: MainButtonProps) {
  const [isHovered, setIsHovered] = useState(false)
  const openDelay =
    menuStyle === 'expanded'
      ? index * 38
      : Math.max(0, Math.min(VISIBLE - 1, index - clampedStart)) * 55
  const closeDelay = menuStyle === 'expanded' ? (areaCount - 1 - index) * 25 : 0
  const animDelay = isOpen ? openDelay : closeDelay
  const hovered = isHovered && !areaActive
  const skew = isRtl ? 'skewX(8deg)' : 'skewX(-8deg)'
  const unskew = isRtl ? 'skewX(-8deg)' : 'skewX(8deg)'
  const closedShift = isRtl ? 'translateX(32px)' : 'translateX(-32px)'
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        height: `${BTN_H}px`,
        width: `${BTN_W}px`,
        flexShrink: 0,
        opacity: isOpen ? 1 : 0,
        transform: isOpen ? skew : `${skew} ${closedShift}`,
        transition: `opacity 250ms ${animDelay}ms ease-out, transform 250ms ${animDelay}ms ease-out, background 150ms ease, border-color 150ms ease, box-shadow 150ms ease`,
        background: areaActive
          ? 'var(--floating-nav-surface-active)'
          : hovered
            ? 'var(--floating-nav-surface-hover)'
            : 'var(--floating-nav-surface)',
        borderColor: areaActive
          ? 'var(--floating-nav-border-active)'
          : hovered
            ? 'var(--floating-nav-border-hover)'
            : 'var(--floating-nav-border)',
        boxShadow: areaActive
          ? `0 0 20px ${accentGlow(30)}, inset 0 0 14px ${accentGlow(14)}`
          : hovered
            ? `0 0 14px ${accentGlow(20)}`
            : 'none',
      }}
      className="flex cursor-pointer items-center rounded-full border px-6 backdrop-blur-sm"
    >
      <span className="flex items-center gap-2.5 text-sm font-medium" style={{ transform: unskew }}>
        {node.icon && (
          <DynamicIcon
            name={node.icon as IconName}
            className="h-4 w-4 shrink-0"
            style={{
              color: areaActive
                ? 'var(--floating-nav-accent)'
                : hovered
                  ? 'var(--floating-nav-accent-soft)'
                  : 'var(--floating-nav-fg-dim)',
              transition: 'color 150ms ease',
            }}
          />
        )}
        <span
          className="truncate"
          style={{
            color: areaActive
              ? 'var(--floating-nav-accent)'
              : hovered
                ? 'var(--floating-nav-fg-bright)'
                : 'var(--floating-nav-fg)',
            transition: 'color 150ms ease',
          }}
        >
          {label}
        </span>
      </span>
    </button>
  )
}

interface SubButtonProps {
  label: string
  subActive: boolean
  index: number
  menuStyle: MenuStyle
  subVisible: boolean
  showSubMenu: boolean
  isRtl: boolean
  onClick: () => void
  onHoverColumn?: (column: 'main' | 'sub') => void
}

function SubButton({
  label,
  subActive,
  index,
  menuStyle,
  subVisible,
  showSubMenu,
  isRtl,
  onClick,
  onHoverColumn,
}: SubButtonProps) {
  const [isHovered, setIsHovered] = useState(false)
  const hovered = isHovered && !subActive
  const skew = isRtl ? 'skewX(8deg)' : 'skewX(-8deg)'
  const unskew = isRtl ? 'skewX(-8deg)' : 'skewX(8deg)'
  const slideIn = isRtl ? 'nav-sub-slide-in-rtl' : 'nav-sub-slide-in'
  const slideOut = isRtl ? 'nav-sub-slide-out-rtl' : 'nav-sub-slide-out'
  const modeStyle: CSSProperties =
    menuStyle === 'expanded'
      ? {
          animation: subVisible
            ? `${slideIn} 200ms ${index * 35}ms ease-out both`
            : `${slideOut} 160ms ease-out both`,
        }
      : {
          transform: skew,
          pointerEvents: showSubMenu ? 'auto' : 'none',
        }
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => {
        setIsHovered(true)
        onHoverColumn?.('sub')
      }}
      onMouseLeave={() => {
        setIsHovered(false)
        onHoverColumn?.('main')
      }}
      style={{
        height: `${BTN_H}px`,
        width: `${BTN_W}px`,
        flexShrink: 0,
        background: subActive
          ? 'var(--floating-nav-surface-sub-active)'
          : hovered
            ? 'var(--floating-nav-surface-hover)'
            : 'var(--floating-nav-surface)',
        borderColor: subActive
          ? 'var(--floating-nav-border-sub-active)'
          : hovered
            ? 'var(--floating-nav-border-hover)'
            : 'var(--floating-nav-border)',
        boxShadow: subActive
          ? `0 0 22px ${accentGlow(40)}, inset 0 0 16px ${accentGlow(18)}`
          : hovered
            ? `0 0 14px ${accentGlow(22)}`
            : 'none',
        transition: 'background 150ms ease, border-color 150ms ease, box-shadow 150ms ease',
        ...modeStyle,
      }}
      className="flex cursor-pointer items-center rounded-full border px-6 backdrop-blur-sm"
    >
      <span
        className="truncate text-sm"
        style={{
          transform: unskew,
          color: subActive
            ? 'var(--floating-nav-accent)'
            : hovered
              ? 'var(--floating-nav-fg-bright)'
              : 'var(--floating-nav-fg-sub)',
          fontWeight: subActive ? 600 : 400,
          transition: 'color 150ms ease',
        }}
      >
        {label}
      </span>
    </button>
  )
}

export function FloatingNavMenu() {
  const { t, i18n } = useTranslation()
  const isRtl = i18n.dir() === 'rtl'
  // The whole menu, not just the selected domain's pages: with a domain-shaped menu (see
  // features/visible-menu's isDomainMenu) its two levels are domain -> page, so focus mode can
  // still reach every domain without the header's domain picker.
  const menuItems = useMenu()
  const permissions = usePermissions()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { style: menuStyle } = useMenuStyle()

  const [isOpen, setIsOpen] = useState(false)
  const [activeAreaId, setActiveAreaId] = useState<string | null>(null)
  const [windowStart, setWindowStart] = useState(0)
  const [subWindowStart, setSubWindowStart] = useState(0)
  const [triggerHovered, setTriggerHovered] = useState(false)
  const wrapRef = useRef<HTMLElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const hoverColRef = useRef<'main' | 'sub'>('main')
  // Expanded-mode sub-menu animation
  const [shownAreaId, setShownAreaId] = useState<string | null>(null)
  const [subVisible, setSubVisible] = useState(false)
  const subTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Rendered purely from the login API's menu, filtered by granted permissions
  // (same belt-and-braces check SideMenu's MenuItem does per node).
  const areas = useMemo(
    () => menuItems.filter((node) => isMenuNodePermitted(node, permissions)),
    [menuItems, permissions],
  )
  const areaCount = areas.length

  function clearSubTimer() {
    if (subTimerRef.current) {
      clearTimeout(subTimerRef.current)
      subTimerRef.current = null
    }
  }

  /** Every close path (trigger toggle, outside click, Escape, navigation) funnels here. */
  function closeMenu() {
    clearSubTimer()
    setIsOpen(false)
    setActiveAreaId(null)
    setSubVisible(false)
    setShownAreaId(null)
  }

  /**
   * Every area select/deselect funnels here - including the expanded-mode
   * sub-column enter/exit sequencing (exit the old column, then enter the new
   * one), which lives in this event handler + its timers rather than an effect
   * reacting to activeAreaId (react-hooks/set-state-in-effect).
   */
  function selectArea(areaId: string | null) {
    const prevId = activeAreaId
    setActiveAreaId(areaId)
    setSubWindowStart(0)
    clearSubTimer()
    if (areaId === null) {
      setSubVisible(false)
      subTimerRef.current = setTimeout(() => setShownAreaId(null), 200)
    } else if (prevId === null) {
      setShownAreaId(areaId)
      setSubVisible(true)
    } else {
      // Switching areas: exit old, then enter new
      setSubVisible(false)
      subTimerRef.current = setTimeout(() => {
        setShownAreaId(areaId)
        setSubVisible(true)
      }, 160)
    }
  }

  // Reset scroll positions/selection when the menu style flips - adjust-state-
  // during-render (react.dev pattern, same as SideMenu's MenuList), not an effect.
  const [syncedMenuStyle, setSyncedMenuStyle] = useState(menuStyle)
  if (menuStyle !== syncedMenuStyle) {
    setSyncedMenuStyle(menuStyle)
    setWindowStart(0)
    setSubWindowStart(0)
    setActiveAreaId(null)
    setSubVisible(false)
    setShownAreaId(null)
  }

  // Don't leak a pending sub-column timer past unmount.
  useEffect(() => clearSubTimer, [])

  // Outside click (and Escape) closes the menu
  useEffect(() => {
    if (!isOpen) return
    function close() {
      if (subTimerRef.current) {
        clearTimeout(subTimerRef.current)
        subTimerRef.current = null
      }
      setIsOpen(false)
      setActiveAreaId(null)
      setSubVisible(false)
      setShownAreaId(null)
    }
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close()
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [isOpen])

  const activeArea = areas.find((a) => a.id === activeAreaId) ?? null
  const subItems = useMemo(
    () =>
      (activeArea?.children ?? []).filter(
        (child) => child.route && isMenuNodePermitted(child, permissions),
      ),
    [activeArea, permissions],
  )

  // ── Windowed mode derived state ──────────────────────────────────────────
  const maxStart = Math.max(0, areaCount - VISIBLE)
  const clampedStart = Math.max(0, Math.min(windowStart, maxStart))
  const canUp = clampedStart > 0
  const canDown = clampedStart < maxStart

  const subMaxStart = Math.max(0, subItems.length - VISIBLE)
  const subClamped = Math.max(0, Math.min(subWindowStart, subMaxStart))
  const canSubUp = subClamped > 0
  const canSubDown = subClamped < subMaxStart
  const showSubMenu = activeAreaId !== null && isOpen

  // ── Expanded-mode sub-menu enter/exit orchestration ───────────────────────
  const shownArea = areas.find((a) => a.id === shownAreaId) ?? null
  const shownSubItems = useMemo(
    () =>
      (shownArea?.children ?? []).filter(
        (child) => child.route && isMenuNodePermitted(child, permissions),
      ),
    [shownArea, permissions],
  )

  // Wheel scrolling (windowed mode only) - routes to the column the mouse is over
  useEffect(() => {
    const el = menuRef.current
    if (!el || !isOpen || menuStyle !== 'windowed') return
    function onWheel(e: WheelEvent) {
      e.preventDefault()
      if (showSubMenu && hoverColRef.current === 'sub') {
        setSubWindowStart((s) => (e.deltaY > 0 ? Math.min(subMaxStart, s + 1) : Math.max(0, s - 1)))
      } else {
        setWindowStart((s) => (e.deltaY > 0 ? Math.min(maxStart, s + 1) : Math.max(0, s - 1)))
      }
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [isOpen, maxStart, subMaxStart, showSubMenu, menuStyle])

  function navigateTo(route: string) {
    void navigate(route)
    closeMenu()
  }

  function handleAreaClick(area: MenuNode) {
    const hasChildren = !!area.children && area.children.length > 0
    // A leaf area (route, no children - e.g. UI Components) navigates directly.
    if (!hasChildren) {
      if (area.route) navigateTo(area.route)
      return
    }
    if (menuStyle === 'windowed') {
      if (area.id === activeAreaId) {
        selectArea(null)
        return
      }
      const idx = areas.findIndex((a) => a.id === area.id)
      setWindowStart(Math.max(0, Math.min(idx - 1, maxStart)))
      selectArea(area.id)
    } else {
      selectArea(area.id === activeAreaId ? null : area.id)
    }
  }

  const clip = isRtl ? 'inset(0px 0px 0px -9999px)' : 'inset(0px -9999px 0px 0px)'

  return (
    <>
      {/* ── Backdrop scrim ──────────────────────────────────────────────────
          Blurs + dims the whole page behind the open menu so the translucent
          buttons stay readable over any content (e.g. the home map). It MUST
          be a sibling of the nav, not a child: the nav's -translate-y-1/2
          transform makes it the containing block for position:fixed children,
          which would trap the scrim inside the menu's own box instead of
          covering the viewport. pointer-events-none keeps outside-click
          behavior unchanged - the document-level mousedown handler still sees
          clicks land outside wrapRef and closes the menu. */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[9998] backdrop-blur-md transition-opacity duration-300"
        style={{
          background: 'var(--floating-nav-overlay)',
          opacity: isOpen ? 1 : 0,
        }}
      />
      {/* Its own nav landmark ("Floating" - distinct from the top nav's / mobile
          drawer's "Main"), so assistive tech and tests can address these buttons
          unambiguously even while the header's identically-named items are in the DOM.
          `pointer-events-none` on the nav itself, `pointer-events-auto` back on the
          trigger: the area/sub buttons stay mounted at opacity 0 (not display:none) so
          they can animate in, which means this flex container's box still grows to fit
          every menu item even while collapsed - with enough real menu areas that
          invisible box grows tall enough to sit on top of unrelated floating panels
          (e.g. the home dashboard's "Select Site" card) and, without this, silently
          swallow clicks meant for them despite rendering nothing visible there. */}
      <nav
        ref={wrapRef}
        aria-label={t('floatingNav.label', 'Floating')}
        className="pointer-events-none fixed start-4 top-1/2 z-[9999] flex -translate-y-1/2 items-center gap-2"
      >
        {/* ── Trigger ─────────────────────────────────────────────────────── */}
        <button
          type="button"
          onClick={() => {
            if (isOpen) {
              closeMenu()
            } else {
              clearSubTimer()
              setSubVisible(false)
              setShownAreaId(null)
              setActiveAreaId(null)
              setIsOpen(true)
            }
          }}
          onMouseEnter={() => setTriggerHovered(true)}
          onMouseLeave={() => setTriggerHovered(false)}
          aria-label={t('floatingNav.toggle', 'Toggle navigation')}
          aria-expanded={isOpen}
          className="pointer-events-auto flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 bg-[var(--floating-nav-trigger-bg)] transition-all duration-300"
          style={{
            borderColor: isOpen
              ? 'var(--floating-nav-accent)'
              : triggerHovered
                ? `color-mix(in srgb, var(--floating-nav-accent) 60%, transparent)`
                : `color-mix(in srgb, var(--floating-nav-accent) 35%, transparent)`,
            boxShadow: isOpen
              ? `0 0 0 4px ${accentGlow(15)}, 0 0 28px ${accentGlow(50)}`
              : triggerHovered
                ? `0 0 0 3px ${accentGlow(10)}, 0 0 18px ${accentGlow(35)}`
                : '0 4px 16px var(--floating-nav-trigger-shadow)',
          }}
        >
          <BrandMark
            className="h-10 w-10"
            style={{
              rotate: isOpen ? '45deg' : '0deg',
              scale: isOpen ? '1.2' : triggerHovered ? '1.1' : '1',
              transition: 'rotate 380ms cubic-bezier(0.34, 1.56, 0.64, 1), scale 600ms ease-out',
            }}
          />
        </button>

        {/* ── EXPANDED MODE ─────────────────────────────────────────────────── */}
        {menuStyle === 'expanded' && (
          <div
            ref={menuRef}
            className="flex flex-col"
            inert={!isOpen || undefined}
            style={{
              gap: `${BTN_GAP_E}px`,
              pointerEvents: isOpen ? 'auto' : 'none',
              marginInlineStart: `-${MENU_PULL_START}px`,
            }}
          >
            {areas.map((area, i) => {
              const areaActive = area.id === activeAreaId
              const shift = arc(i, areaCount)
              const subCount = shownSubItems.length
              const startRow = Math.floor((areaCount - subCount) / 2)
              const subItemIndex = i - startRow
              const hasSubItem =
                shownAreaId !== null && subItemIndex >= 0 && subItemIndex < subCount
              const subItem = hasSubItem ? shownSubItems[subItemIndex] : null

              return (
                <div
                  key={area.id}
                  className="flex items-center"
                  style={{ marginInlineStart: `${shift}px`, gap: `${SUB_INNER_GAP}px` }}
                >
                  <MainButton
                    node={area}
                    label={t(area.labelKey)}
                    index={i}
                    areaCount={areaCount}
                    areaActive={areaActive}
                    isOpen={isOpen}
                    menuStyle={menuStyle}
                    clampedStart={clampedStart}
                    isRtl={isRtl}
                    onClick={() => handleAreaClick(area)}
                  />
                  {subItem && (
                    <SubButton
                      label={t(subItem.labelKey)}
                      subActive={pathname === subItem.route}
                      index={subItemIndex}
                      menuStyle={menuStyle}
                      subVisible={subVisible}
                      showSubMenu={showSubMenu}
                      isRtl={isRtl}
                      onClick={() => subItem.route && navigateTo(subItem.route)}
                    />
                  )}
                </div>
              )
            })}
          </div>
        )}

        {/* ── WINDOWED MODE ─────────────────────────────────────────────────── */}
        {menuStyle === 'windowed' && (
          <div
            ref={menuRef}
            className="flex flex-col"
            inert={!isOpen || undefined}
            style={{
              marginInlineStart: `-${MENU_PULL_START}px`,
              gap: 6,
              pointerEvents: isOpen ? 'auto' : 'none',
            }}
          >
            {/* Up arrows */}
            <div className="flex items-center">
              <ArrowBtn
                dir="up"
                onClick={() => setWindowStart((s) => Math.max(0, s - 1))}
                visible={canUp}
                isOpen={isOpen}
                isRtl={isRtl}
                label={t('floatingNav.scrollUp', 'Scroll menu up')}
              />
              <ArrowBtn
                dir="up"
                onClick={() => setSubWindowStart((s) => Math.max(0, s - 1))}
                visible={showSubMenu && canSubUp}
                isOpen={isOpen}
                isRtl={isRtl}
                label={t('floatingNav.scrollSubUp', 'Scroll submenu up')}
                marginStart={SUB_ARROW_MS}
              />
            </div>

            {/* Clipped viewport */}
            <div style={{ position: 'relative', height: CLIP_H, clipPath: clip }}>
              {/* Main column */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: BTN_GAP_W,
                  transform: `translateY(-${clampedStart * ROW_H_W}px)`,
                  transition: `transform ${SLIDE}`,
                }}
              >
                {areas.map((area, i) => {
                  const visPos = i - clampedStart
                  const arcPos = Math.max(0, Math.min(VISIBLE - 1, visPos))
                  const shift = arc(arcPos, VISIBLE)
                  const areaActive = area.id === activeAreaId
                  return (
                    <div
                      key={area.id}
                      style={{
                        marginInlineStart: `${shift}px`,
                        transition: `margin-inline-start ${SLIDE}`,
                      }}
                    >
                      <MainButton
                        node={area}
                        label={t(area.labelKey)}
                        index={i}
                        areaCount={areaCount}
                        areaActive={areaActive}
                        isOpen={isOpen}
                        menuStyle={menuStyle}
                        clampedStart={clampedStart}
                        isRtl={isRtl}
                        onClick={() => handleAreaClick(area)}
                      />
                    </div>
                  )
                })}
              </div>

              {/* Sub column - independently positioned, pointer-events managed per button */}
              <div
                inert={!showSubMenu || undefined}
                style={{
                  position: 'absolute',
                  top: 0,
                  insetInlineStart: 0,
                  opacity: showSubMenu ? 1 : 0,
                  transform: showSubMenu
                    ? 'translateX(0)'
                    : isRtl
                      ? 'translateX(-14px)'
                      : 'translateX(14px)',
                  pointerEvents: 'none',
                  transition: 'opacity 220ms ease, transform 220ms ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: BTN_GAP_W,
                    transform: `translateY(-${subClamped * ROW_H_W}px)`,
                    transition: `transform ${SLIDE}`,
                  }}
                >
                  {subItems.map((item, j) => {
                    const visPos = j - subClamped
                    const arcPos = Math.max(0, Math.min(VISIBLE - 1, visPos))
                    const shift = arc(arcPos, VISIBLE) + BTN_W + SUB_INNER_GAP
                    return (
                      <div
                        key={item.id}
                        style={{
                          marginInlineStart: `${shift}px`,
                          transition: `margin-inline-start ${SLIDE}`,
                        }}
                      >
                        <SubButton
                          label={t(item.labelKey)}
                          subActive={pathname === item.route}
                          index={j}
                          menuStyle={menuStyle}
                          subVisible={subVisible}
                          showSubMenu={showSubMenu}
                          isRtl={isRtl}
                          onClick={() => item.route && navigateTo(item.route)}
                          onHoverColumn={(column) => {
                            hoverColRef.current = column
                          }}
                        />
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* Down arrows */}
            <div className="flex items-center">
              <ArrowBtn
                dir="down"
                onClick={() => setWindowStart((s) => Math.min(maxStart, s + 1))}
                visible={canDown}
                isOpen={isOpen}
                isRtl={isRtl}
                label={t('floatingNav.scrollDown', 'Scroll menu down')}
              />
              <ArrowBtn
                dir="down"
                onClick={() => setSubWindowStart((s) => Math.min(subMaxStart, s + 1))}
                visible={showSubMenu && canSubDown}
                isOpen={isOpen}
                isRtl={isRtl}
                label={t('floatingNav.scrollSubDown', 'Scroll submenu down')}
                marginStart={SUB_ARROW_MS}
              />
            </div>
          </div>
        )}
      </nav>
    </>
  )
}
