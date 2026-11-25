import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
} from 'react'
import { cn, usePrefersReducedMotion } from '@/shared/lib'
import { useIsRtl } from '@/shared/i18n'
import { BrandLogo } from './BrandLogo'
import { DynamicIcon, type IconName } from './DynamicIcon'

const STAGGER_MS = 60
const ITEM_OPEN_MS = 260
const ITEM_CLOSE_MS = 180
const FLASH_MS = 700
const EASE_OUT_EXPO = 'cubic-bezier(0.16, 1, 0.3, 1)'

const KF_IN = 'brand-rail-item-in'
const KF_IN_RTL = 'brand-rail-item-in-rtl'
const KF_OUT = 'brand-rail-item-out'
const KF_OUT_RTL = 'brand-rail-item-out-rtl'
const IN_KEYFRAME_NAMES = new Set([KF_IN, KF_IN_RTL])

function pickKeyframe(isOpen: boolean, isRtl: boolean): string {
  if (isOpen) return isRtl ? KF_IN_RTL : KF_IN
  return isRtl ? KF_OUT_RTL : KF_OUT
}

export interface BrandPulseRailItem {
  /** Stable React key, and the value item activation is reported with. */
  id: string
  /** Visible label - already-translated copy supplied by the caller. */
  label: string
  /** kebab-case lucide name, resolved through shared/ui's DynamicIcon. */
  icon?: IconName
  /** Renders the item as an `<a href>` instead of a `<button>`. */
  href?: string
  /** Fires on activation, for both the `<button>` and the `<a>` form. */
  onSelect?: () => void
}

export interface BrandPulseRailProps {
  /** The rail's contents, rendered in order from the logo toward the reading-end side. */
  items: readonly BrandPulseRailItem[]
  /** Same reason BrandLogo/BrandLoader need this - shared/ui can't call useTheme() itself (FSD
   * layer direction), so the caller resolves the mode and passes it down. Forwarded only to the
   * trigger's BrandLogo (which picks between two pre-made contrast SVGs); it does not theme the
   * rest of the component, which uses theme-aware semantic tokens throughout. */
  mode: 'light' | 'dark'
  /** Accessible name for the pulsing logo trigger. */
  triggerLabel?: string
  /** Accessible name for the rail's `<ul>`. */
  railLabel?: string
  /** Accessible name for the trailing enforcement-camera icon. */
  cameraLabel?: string
  /** Trigger circle diameter in px; item height and the camera cap scale off it. */
  size?: number
  /** Whether a mouse hover opens the rail in addition to a click. */
  openOnHover?: boolean
  className?: string
}

type OpenedBy = 'hover' | 'click' | null

/** Open/close/flash state machine, extracted to keep BrandPulseRail's own body under Sonar's
 * cognitive-complexity threshold. See the component doc comment for the interaction contract. */
function useRailOpenState(openOnHover: boolean, reduced: boolean) {
  const [openedBy, setOpenedBy] = useState<OpenedBy>(null)
  const [rolledOut, setRolledOut] = useState(false)
  const [openCount, setOpenCount] = useState(0)
  const isOpen = openedBy !== null

  const open = (by: 'hover' | 'click') => {
    setOpenedBy(by)
    setOpenCount((count) => count + 1)
    setRolledOut(reduced)
  }
  // Stable identity - the Escape-key document listener effect keys off this alone (see the
  // component body) so it doesn't need to re-subscribe on every render while open.
  const close = useCallback(() => {
    setOpenedBy(null)
    setRolledOut(false)
  }, [])

  const onPointerEnter = (event: PointerEvent) => {
    if (openOnHover && event.pointerType === 'mouse' && !isOpen) open('hover')
  }
  const onPointerLeave = () => {
    if (openedBy === 'hover') close()
    // A click-open is pinned and deliberately survives mouse-leave.
  }
  const onTriggerClick = () => {
    if (isOpen && openedBy === 'click') {
      close()
      return
    }
    // Either closed, or hover-opened (in which case a click pins it as 'click' rather than
    // closing it - the user hovered then clicked, meaning "keep it open").
    open('click')
  }
  const onBlurCapture = (event: FocusEvent) => {
    if (!event.currentTarget.contains(event.relatedTarget)) close()
  }
  const onRolledOut = () => setRolledOut(true)

  return {
    isOpen,
    rolledOut,
    openCount,
    open,
    close,
    onPointerEnter,
    onPointerLeave,
    onTriggerClick,
    onBlurCapture,
    onRolledOut,
  }
}

interface RailItemProps {
  item: BrandPulseRailItem
  index: number
  isOpen: boolean
  isRtl: boolean
  reduced: boolean
  height: number
  onActivate: () => void
}

function RailItem({
  item,
  index,
  isOpen,
  isRtl,
  reduced,
  height,
  onActivate,
}: Readonly<RailItemProps>) {
  const keyframeName = pickKeyframe(isOpen, isRtl)
  const delayMs = isOpen ? index * STAGGER_MS : 0
  const durationMs = isOpen ? ITEM_OPEN_MS : ITEM_CLOSE_MS
  const style: CSSProperties = {
    height,
    animation: reduced
      ? undefined
      : `${keyframeName} ${durationMs}ms ${delayMs}ms ${EASE_OUT_EXPO} both`,
  }
  const content = (
    <span className="flex items-center gap-2 whitespace-nowrap px-3 text-sm font-normal">
      {item.icon && <DynamicIcon name={item.icon} className="size-4 shrink-0" />}
      {item.label}
    </span>
  )

  const handleActivate = () => {
    item.onSelect?.()
    onActivate()
  }

  if (item.href) {
    return (
      <li style={style} className="flex items-center rounded-full border border-border bg-card">
        <a href={item.href} onClick={handleActivate} className="flex h-full items-center">
          {content}
        </a>
      </li>
    )
  }
  return (
    <li style={style} className="flex items-center rounded-full border border-border bg-card">
      <button
        type="button"
        onClick={handleActivate}
        className="flex h-full cursor-pointer items-center"
      >
        {content}
      </button>
    </li>
  )
}

interface CameraCapProps {
  label: string
  isOpen: boolean
  isRtl: boolean
  reduced: boolean
  itemCount: number
  size: number
  openCount: number
  showFlash: boolean
  onRolledOut: () => void
}

function CameraCap({
  label,
  isOpen,
  isRtl,
  reduced,
  itemCount,
  size,
  openCount,
  showFlash,
  onRolledOut,
}: Readonly<CameraCapProps>) {
  const keyframeName = pickKeyframe(isOpen, isRtl)
  const delayMs = isOpen ? itemCount * STAGGER_MS : 0
  const durationMs = isOpen ? ITEM_OPEN_MS : ITEM_CLOSE_MS
  return (
    <li
      data-testid="brand-pulse-rail-cap"
      onAnimationEnd={(event) => {
        // animationend bubbles from the flash overlay's own animation - only the cap's own
        // entrance counts, and only the *entrance* keyframe (ignore the -out ones on close).
        if (event.target !== event.currentTarget) return
        if (!IN_KEYFRAME_NAMES.has(event.animationName)) return
        onRolledOut()
      }}
      style={{
        position: 'relative',
        width: size * 0.55,
        height: size * 0.55,
        animation: reduced
          ? undefined
          : `${keyframeName} ${durationMs}ms ${delayMs}ms ${EASE_OUT_EXPO} both`,
      }}
    >
      {/* role="img" lives on this inner span, not the <li> itself - axe's "list" rule flags a
          <ul> whose direct child loses its implicit listitem role to a conflicting role. */}
      <span
        role="img"
        aria-label={label}
        className="block size-full"
        style={{ color: 'var(--primary)' }}
      >
        <HousingCchIcon className="size-full" />
      </span>
      {showFlash && (
        <span
          key={openCount}
          aria-hidden="true"
          data-rail-flash="true"
          style={{
            position: 'absolute',
            inset: -6,
            borderRadius: '50%',
            pointerEvents: 'none',
            background:
              'radial-gradient(circle, color-mix(in srgb, var(--primary) 85%, transparent) 0%, transparent 70%)',
            animation: `brand-camera-flash ${FLASH_MS}ms ease-out both`,
          }}
        />
      )}
    </li>
  )
}

export interface HousingCchIconProps {
  className?: string
}

/**
 * Vitronic's speed-camera housing icon, ported by hand from the private (non-npm)
 * VtWebGuiIcons package at `RRM.Web/VtWebGuiIcons` - a JSON path collection, not a font or
 * sprite. Only this one glyph is inlined here; the surrounding 343 kB `icons.json` is
 * deliberately not vendored for a single icon. lucide has no equivalent, and DynamicIcon
 * (lucide-backed, kebab-case names) cannot resolve it.
 */
export function HousingCchIcon({ className }: Readonly<HousingCchIconProps>) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M6.4 0a1 1 0 0 0-1 1v16.8c0 .55.448 1 1 1h4.1V24h1v-5.2h1V24h1v-5.2h.9c.1 0 .2-.02.3-.05l3.2-1c.42-.13.7-.51.7-.95V2a.997.997 0 0 0-.7-.955l-3.2-1C14.6.015 14.5 0 14.4 0Zm1 2h6.5v3.551H7.4Zm7.5.203 1.7.531V5.8l-1.7-.236ZM7.4 8.449h6.5V9.6H7.4Zm7.5.016 1.7.035v1.1l-1.7-.016Zm1.7 2.435v1l-1.7.1v-1.02Zm-9.2.1h6.5v1.05H7.4Zm9.2 3.5v1.56l-1.7.54v-1.69Zm-9.2.45h6.5v1.85H7.4Z"
      />
    </svg>
  )
}

/**
 * The vitronic logo in a pulsing circular trigger that, on hover or click, rolls a rail of
 * caller-supplied actions out toward the reading-end side, ending in the enforcement-camera
 * icon (`HousingCchIcon`) which flashes once the rail is fully open.
 *
 * Not a duplicate of `widgets/FloatingNavMenu` (the app's other BrandLogo-triggered menu):
 * that one is menu-API-driven, arc-shaped, vertical, always-dark, fixed-position app chrome
 * entangled with `entities/menu`/`features/nav-menu-style`; this is a generic, props-driven,
 * straight, horizontal, theme-aware `shared/ui` primitive with no upward dependency. What is
 * reused: `BrandLogo` (via its documented `style` escape hatch), `DynamicIcon`, `useIsRtl`.
 *
 * Interaction: hover opens (mouse only - touch synthesizes a `pointerenter` immediately before
 * `click`, so hover-open is gated on `pointerType === 'mouse'` to avoid a double-toggle), click
 * pins it open (survives a subsequent mouse-leave), Escape closes and refocuses the trigger, and
 * losing focus to outside the wrapper closes it. There is deliberately no document-level
 * outside-click listener the way FloatingNavMenu has one: this is an inline component, not a
 * fixed overlay, so blur-capture alone is sufficient. There is also deliberately no
 * open-on-focus: a real click fires `focus` before `click` on the same element, so an
 * open-on-focus handler would open the rail and then the following click would immediately
 * close it again. Keyboard reachability doesn't need it - Enter/Space on the trigger opens it via
 * the native click, and Tab then continues forward into the now-reachable items.
 */
export function BrandPulseRail({
  items,
  mode,
  triggerLabel = 'Open menu',
  railLabel = 'Quick actions',
  cameraLabel = 'Enforcement camera',
  size = 64,
  openOnHover = true,
  className,
}: Readonly<BrandPulseRailProps>) {
  const railId = useId()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const isRtl = useIsRtl()
  const reduced = usePrefersReducedMotion()
  const {
    isOpen,
    rolledOut,
    openCount,
    close,
    onPointerEnter,
    onPointerLeave,
    onTriggerClick,
    onBlurCapture,
    onRolledOut,
  } = useRailOpenState(openOnHover, reduced)

  const showFlash = isOpen && rolledOut && !reduced

  // A JSX onKeyDown on this wrapper div would trip jsx-a11y/no-static-element-interactions (a
  // non-interactive element gaining a keyboard handler) - a document-level listener, scoped to
  // only run while open, is the same escape hatch FloatingNavMenu already uses for its own
  // Escape-closes-and-outside-click-closes handling.
  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') {
        close()
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen, close])

  return (
    <div
      className={cn('relative flex items-center gap-2', className)}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onBlurCapture={onBlurCapture}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel}
        aria-expanded={isOpen}
        aria-controls={railId}
        onClick={onTriggerClick}
        className="flex shrink-0 cursor-pointer items-center justify-center rounded-full border-2 border-primary bg-card transition-colors"
        style={{
          width: size,
          height: size,
          boxShadow: isOpen
            ? '0 0 20px color-mix(in srgb, var(--primary) 30%, transparent)'
            : 'none',
        }}
      >
        <BrandLogo
          mode={mode}
          alt=""
          style={{
            width: size * 0.55,
            height: size * 0.55,
            animation: reduced ? undefined : 'brand-heartbeat 1.4s ease-in-out infinite',
          }}
        />
      </button>

      <ul
        id={railId}
        aria-label={railLabel}
        inert={!isOpen || undefined}
        className="flex list-none items-center gap-2 p-0"
      >
        {items.map((item, index) => (
          <RailItem
            key={item.id}
            item={item}
            index={index}
            isOpen={isOpen}
            isRtl={isRtl}
            reduced={reduced}
            height={size * 0.75}
            onActivate={close}
          />
        ))}
        <CameraCap
          label={cameraLabel}
          isOpen={isOpen}
          isRtl={isRtl}
          reduced={reduced}
          itemCount={items.length}
          size={size}
          openCount={openCount}
          showFlash={showFlash}
          onRolledOut={onRolledOut}
        />
      </ul>
    </div>
  )
}
