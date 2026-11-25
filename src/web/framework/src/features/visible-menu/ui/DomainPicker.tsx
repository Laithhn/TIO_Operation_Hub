import { useId, useState, type CSSProperties, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { LayoutGrid, Lock, X } from 'lucide-react'
import type { MenuNode } from '@/entities/menu'
import { cn } from '@/shared/lib'
import {
  HUB_LOGO_RADIUS,
  HUB_NEEDLE_TIP,
  HUB_WEDGE_FADE_START,
  sectorBorderPath,
  sectorWedgePath,
} from '../lib/domainSectors'
import { Dialog, DialogBareContent, DialogTitle, DynamicIcon, type IconName } from '@/shared/ui'
import { useDomainStatus } from '../model/domainStatus'
import { DomainStatusPanel } from './DomainStatusPanel'

export interface DomainPickerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The domains to offer, placed clockwise from the top in menu order - except a `hub` domain,
   * which the centre logo opens instead. */
  domains: MenuNode[]
  /** The currently shown domain's id - highlighted, and marked `aria-current`. */
  selectedId: string | null
  /** Called with the picked domain's id; the picker closes itself afterwards. */
  onSelect: (domainId: string) => void
}

/** Angle (degrees, 0 = up, clockwise) of the `index`-th of `count` evenly spaced domains. */
function domainAngle(index: number, count: number): number {
  return (360 / count) * index - 90
}

/** Opening sequence (keyframes in theme.css): the ring and the needles grow out of the centre, the nodes fly in one after
 * another, then the centre logo drops in once they've landed. */
const SECTOR_DELAY_MS = 60
const NODE_DELAY_MS = 120
const NODE_STAGGER_MS = 55
const NODE_DURATION_MS = 560
const CORE_DELAY_MS = 700

/** Marks a domain's two hit areas - its node's button and its whole sector of the ring - so moving
 * the pointer from one to the other isn't a leave. */
const HIT_ATTR = 'data-domain-hit'

/** Whether the pointer left for another part of the same domain (its sector or its button). */
function staysOnDomain(event: PointerEvent<Element>, domainId: string): boolean {
  const to = event.relatedTarget
  return to instanceof Element && to.closest(`[${HIT_ATTR}]`)?.getAttribute(HIT_ATTR) === domainId
}

/** When the `index`-th node's fly-in starts. */
function nodeDelay(index: number): number {
  return NODE_DELAY_MS + index * NODE_STAGGER_MS
}

interface DomainNodeProps {
  domain: MenuNode
  /** Position in the ring - staggers the node's fly-in. */
  index: number
  angle: number
  isSelected: boolean
  /** Hovered or focused (an open domain only) - its icon plays its motion (`data-icon-active`). */
  isActive: boolean
  onSelect: () => void
  /** Pointer / focus entered (true) or left (false) the node - lights its wedge and shows the
   * domain in the status panel. */
  onHoverChange: (hovered: boolean) => void
  /** The status panel's id, while it shows this domain. */
  describedBy?: string
}

/** Classes of a domain's icon - a bare line icon, as on the landing hub: teal and glowing when
 * selected, teal and a little larger on hover, faded to half when locked. */
function nodeIconClass(isSelected: boolean, isLocked: boolean): string {
  if (isLocked) return 'text-[var(--domain-picker-locked)]'
  return cn(
    'group-hover:scale-110',
    isSelected
      ? 'text-[var(--domain-picker-accent)] drop-shadow-[0_0_10px_var(--domain-picker-glow)]'
      : 'text-[var(--domain-picker-fg)] group-hover:text-[var(--domain-picker-accent)]',
  )
}

/** Thin strokes, like the landing hub's line-art icons. */
const ICON_STROKE = 1.25

/** A domain's own icon, filling its node - the ring shows icons only; the name is the button's
 * accessible name and the status panel's heading. A locked domain keeps its icon (faded by its
 * colour) with a small lock badge. */
function NodeIcon({ domain }: Readonly<{ domain: MenuNode }>) {
  return (
    <span className="relative flex size-full">
      {domain.icon ? (
        <DynamicIcon
          name={domain.icon as IconName}
          className="size-full"
          strokeWidth={ICON_STROKE}
        />
      ) : (
        <LayoutGrid className="size-full" strokeWidth={ICON_STROKE} />
      )}
      {domain.locked && (
        <Lock
          aria-hidden="true"
          className="absolute bottom-0 end-0 size-5 rounded-full bg-[var(--domain-picker-bg)] p-0.5"
          strokeWidth={2}
        />
      )}
    </span>
  )
}

function DomainNode({
  domain,
  index,
  angle,
  isSelected,
  isActive,
  onSelect,
  onHoverChange,
  describedBy,
}: Readonly<DomainNodeProps>) {
  const { t } = useTranslation()
  const isLocked = !!domain.locked
  return (
    // A zero-size anchor rotated out to the ring, then counter-rotated so its content stays
    // upright; the button centres its icon circle on that point.
    <div
      className="domain-picker-anim absolute left-1/2 top-1/2 size-0"
      style={{
        transform: `rotate(${angle}deg) translateX(var(--domain-ring-radius)) rotate(${-angle}deg)`,
        animation: `domain-node-in ${NODE_DURATION_MS}ms cubic-bezier(0.16, 1, 0.3, 1) ${nodeDelay(index)}ms both`,
      }}
    >
      <button
        type="button"
        aria-label={t(domain.labelKey)}
        aria-current={isSelected || undefined}
        aria-disabled={isLocked || undefined}
        aria-describedby={describedBy}
        {...{ [HIT_ATTR]: domain.id }}
        onClick={isLocked ? undefined : onSelect}
        onPointerEnter={() => onHoverChange(true)}
        onPointerLeave={(event) => {
          if (!staysOnDomain(event, domain.id)) onHoverChange(false)
        }}
        onFocus={() => onHoverChange(true)}
        onBlur={() => onHoverChange(false)}
        className={cn(
          'group absolute left-0 top-0 size-[calc(var(--domain-node-half)*2)] -translate-x-1/2 -translate-y-1/2',
          isLocked ? 'cursor-not-allowed' : 'cursor-pointer',
          'focus-visible:outline-none',
        )}
      >
        <span
          data-icon-active={isActive || undefined}
          className={cn(
            'flex size-full items-center justify-center rounded-full transition-all duration-200',
            'group-focus-visible:ring-2 group-focus-visible:ring-[var(--domain-picker-accent)]',
            nodeIconClass(isSelected, isLocked),
          )}
        >
          <NodeIcon domain={domain} />
        </span>
      </button>
    </div>
  )
}

/** Half the width of the hub's SVG (sectors and logo), in its own units - room for the needles. */
const HUB_VIEW_HALF = 120

/** A length in hub units as CSS, scaled to the logo's size (`--domain-core-size` is its diameter). */
function hubLength(units: number): string {
  return `calc(var(--domain-core-size) * ${units / (HUB_LOGO_RADIUS * 2)})`
}

/** The landing hub's logo, drawn from its own paths: a white disc with the navy V and head - no
 * ring of its own (the hub's white ring is drawn round it). */
function HubLogo({ hidden }: Readonly<{ hidden: boolean }>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="73.1 58.1 84 84"
      className={cn(
        'size-full transition-[transform,opacity] duration-300',
        hidden ? 'scale-75 opacity-0' : 'group-hover:scale-90',
      )}
    >
      <circle cx="115.1" cy="100.1" r={HUB_LOGO_RADIUS} fill="#ffffff" />
      <path
        fill="var(--domain-picker-bg)"
        d="M 95.7 84.4 c 9.8 8.9 19.4 27.1 19.4 27.2 c 0.1 -0.1 9.6 -18.3 19.4 -27.2 l 11.1 4.3 c 0 0 -16.9 14.3 -24.2 37.9 h -12.6 c -7.3 -23.5 -24.2 -37.9 -24.2 -37.9 L 95.7 84.4 Z"
      />
      <circle cx="115.2" cy="88" r="8.7" fill="var(--domain-picker-bg)" />
    </svg>
  )
}

/** The hub domain's icon in the centre: a teal disc that swaps in for the logo (the "Navigation
 * 6c" design) while the logo itself is hovered, re-keyed per domain so each hover replays the swap. Its icon plays its own motion
 * (`data-icon-active`), as the design's centre does. */
function CentreIcon({ domain }: Readonly<{ domain: MenuNode }>) {
  return (
    <span
      data-icon-active
      aria-hidden="true"
      className={cn(
        'domain-picker-anim pointer-events-none absolute inset-[6%] flex items-center justify-center rounded-full',
        'border-2 border-[var(--domain-picker-accent)] bg-[radial-gradient(circle,var(--domain-picker-core-fill),var(--domain-picker-bg))]',
        'text-[var(--domain-picker-accent)] shadow-[0_0_40px_var(--domain-picker-glow)]',
      )}
      style={{ animation: 'domain-core-swap 420ms cubic-bezier(0.16, 1, 0.3, 1) both' }}
    >
      {domain.icon ? (
        <DynamicIcon
          name={domain.icon as IconName}
          className="size-[60%]"
          strokeWidth={ICON_STROKE}
        />
      ) : (
        <LayoutGrid className="size-[60%]" strokeWidth={ICON_STROKE} />
      )}
    </span>
  )
}

/** Whether a domain is lit by the pointer / focus - an open domain only (a locked one stays dark). */
function isLit(domain: MenuNode, hoveredId: string | null) {
  return !domain.locked && domain.id === hoveredId
}

/** How much a domain's wedge shows: full while hovered, faint for the shown domain. */
function wedgeOpacity(domain: MenuNode, selectedId: string | null, hoveredId: string | null) {
  if (domain.locked) return 0
  if (isLit(domain, hoveredId)) return 1
  return domain.id === selectedId ? 0.3 : 0
}

/**
 * Full-screen radial domain chooser opened from the header's centre logo (the "Navigation 6c"
 * design), in the ViTIP landing hub's look over a frosted navy glass that lets the page show
 * through: its logo inside a white ring broken into one piece per
 * domain - its arc of the ring with a pointed needle standing at each edge, a gap between
 * neighbours - each domain a bare line icon with its name outside it. The whole sector - icon,
 * glow area, out to the needles' tips - is the domain's hover and click area. Hovering one fills its
 * piece, between its needles, with a teal glow; the current one glows teal. A `locked` domain is
 * faded with a lock badge - its hover card says why, and it can't be picked. Picking a domain (or
 * the centre logo, or Escape, or the backdrop) closes it. A `hub` domain has no piece of the ring:
 * the centre logo picks it. Beside the ring (from `lg`), a panel shows the hovered or focused
 * domain, and the open one while nothing is - the hub too, while the centre logo is hovered: its
 * name and description and, when the
 * application supplies one (`createFrameworkRouter({ domainStatus })`), its status - KPIs and the
 * latest alerts. Only while the centre logo itself is hovered does it give way to the hub's icon -
 * hovering a domain of the ring leaves it as it is.
 */
export function DomainPicker({
  open,
  onOpenChange,
  domains,
  selectedId,
  onSelect,
}: Readonly<DomainPickerProps>) {
  const { t } = useTranslation()
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const glowId = useId()
  const panelId = useId()
  const statusOf = useDomainStatus()
  const hub = domains.find((domain) => domain.hub && !domain.locked)
  const active = domains.find((domain) => domain.id === hoveredId) ?? null
  // The panel shows the hovered or focused domain, and the open one while nothing is.
  const shown = active ?? domains.find((domain) => domain.id === selectedId) ?? null
  // the centre swaps its logo for the hub's icon only while the logo itself is hovered
  const centreDomain = hub && active?.id === hub.id ? hub : null
  // a locked domain's status is not the caller's to see
  const shownStatus = shown && !shown.locked ? statusOf?.(shown.id) : undefined
  const pick = (domain: MenuNode) => {
    if (domain.locked) return
    onSelect(domain.id)
    onOpenChange(false)
  }
  const hover = (domainId: string, hovered: boolean) =>
    setHoveredId((current) => {
      if (hovered) return domainId
      return current === domainId ? null : current
    })
  // The ring's pieces - every domain but the hub, which the centre logo stands for.
  const ringDomains = domains.filter((domain) => !domain.hub)
  const step = 360 / Math.max(ringDomains.length, 1)
  // Labels sit outside the ring, so the ring leaves room for them on each side on a phone.
  const ringStyle = {
    '--domain-ring-radius': 'min(230px, 31vw)',
    '--domain-node-half': 'min(46px, 7.5vw)',
    '--domain-core-size': 'min(200px, 27vw)',
  } as CSSProperties

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogBareContent
        aria-describedby={undefined}
        className={cn(
          'flex flex-col items-center justify-center bg-[linear-gradient(180deg,var(--domain-picker-glass-top),var(--domain-picker-glass-bottom))] backdrop-blur-[14px] backdrop-saturate-[1.25]',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0',
        )}
        onClick={(event) => {
          if (event.target === event.currentTarget) onOpenChange(false)
        }}
      >
        <DialogTitle className="sr-only">{t('domainPicker.title', 'Choose a domain')}</DialogTitle>
        <button
          type="button"
          aria-label={t('domainPicker.closeButton', 'Close')}
          title={t('domainPicker.closeButton', 'Close')}
          onClick={() => onOpenChange(false)}
          className={cn(
            'absolute end-5 top-4 z-10 flex size-9 items-center justify-center border border-[var(--domain-picker-node-border)] bg-white/5 text-[var(--domain-picker-fg)] transition-colors hover:bg-white/15',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--domain-picker-accent)]',
          )}
        >
          <X aria-hidden="true" className="size-4" />
        </button>
        <div className="pointer-events-none flex items-center gap-[min(6vw,6rem)]">
          <div
            className="pointer-events-auto relative size-[calc(var(--domain-ring-radius)*2+var(--domain-node-half)*3)] shrink-0"
            style={ringStyle}
          >
            {/* a soft teal light behind the ring, as on the landing */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1/4 bg-[radial-gradient(closest-side,var(--domain-picker-halo),transparent)]"
            />
            <svg
              aria-hidden="true"
              viewBox={`${-HUB_VIEW_HALF} ${-HUB_VIEW_HALF} ${HUB_VIEW_HALF * 2} ${HUB_VIEW_HALF * 2}`}
              className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible"
              style={{ width: hubLength(HUB_VIEW_HALF * 2), height: hubLength(HUB_VIEW_HALF * 2) }}
            >
              <defs>
                {/* bright at the ring, fading out towards the needles' tips */}
                <radialGradient
                  id={glowId}
                  gradientUnits="userSpaceOnUse"
                  cx="0"
                  cy="0"
                  r={HUB_NEEDLE_TIP}
                >
                  <stop offset={HUB_WEDGE_FADE_START} stopColor="var(--domain-picker-wedge)" />
                  <stop offset="1" stopColor="var(--domain-picker-wedge-fade)" />
                </radialGradient>
              </defs>
              {ringDomains.map((domain, index) => (
                // Grows in with its domain's icon on opening; the path inside keeps its own opacity
                // (an animation's end state would override it) for hover.
                <g
                  key={`glow-${domain.id}`}
                  className="domain-picker-anim [transform-box:view-box] [transform-origin:center]"
                  style={{
                    animation: `domain-sector-in ${NODE_DURATION_MS}ms cubic-bezier(0.16, 1, 0.3, 1) ${nodeDelay(index)}ms both`,
                  }}
                >
                  <path
                    // Hovered, the glow and the domain's piece (arc and needles) are one path with one
                    // gradient fill: a single shape has no edge between the two for a seam to show
                    // on, and no overlap of two translucent layers to band.
                    d={
                      isLit(domain, hoveredId)
                        ? `${sectorWedgePath(domainAngle(index, ringDomains.length), step)} ${sectorBorderPath(domainAngle(index, ringDomains.length), step)}`
                        : sectorWedgePath(domainAngle(index, ringDomains.length), step)
                    }
                    fill={`url(#${glowId})`}
                    // The whole sector answers the pointer like the domain's icon does - a mouse
                    // convenience; the icon's button stays the keyboard's way in.
                    {...{ [HIT_ATTR]: domain.id }}
                    onPointerEnter={() => hover(domain.id, true)}
                    onPointerLeave={(event) => {
                      if (!staysOnDomain(event, domain.id)) hover(domain.id, false)
                    }}
                    onClick={() => pick(domain)}
                    className={cn(
                      'transition-opacity duration-300 [pointer-events:all]',
                      domain.locked ? 'cursor-not-allowed' : 'cursor-pointer',
                    )}
                    style={{ opacity: wedgeOpacity(domain, selectedId, hoveredId) }}
                  />
                </g>
              ))}
              {ringDomains.map((domain, index) => (
                // the domain's piece: its arc of the ring and the needles at its two edges
                <path
                  key={`border-${domain.id}`}
                  d={sectorBorderPath(domainAngle(index, ringDomains.length), step)}
                  // Hovered, this piece is drawn inside its glow's shape (above) instead.
                  fill={isLit(domain, hoveredId) ? 'none' : 'var(--domain-picker-ring)'}
                  className="domain-picker-anim [transform-box:view-box] [transform-origin:center]"
                  style={{
                    animation: `domain-sector-in 480ms cubic-bezier(0.16, 1, 0.3, 1) ${SECTOR_DELAY_MS + index * NODE_STAGGER_MS}ms both`,
                  }}
                />
              ))}
            </svg>
            <button
              type="button"
              aria-label={hub ? t(hub.labelKey) : t('domainPicker.close', 'Close domain picker')}
              aria-current={hub && hub.id === selectedId ? 'true' : undefined}
              aria-describedby={hub && shown?.id === hub.id ? panelId : undefined}
              onClick={() => {
                if (hub) onSelect(hub.id)
                onOpenChange(false)
              }}
              onPointerEnter={() => hub && hover(hub.id, true)}
              onPointerLeave={() => hub && hover(hub.id, false)}
              onFocus={() => hub && hover(hub.id, true)}
              onBlur={() => hub && hover(hub.id, false)}
              className={cn(
                'group absolute left-1/2 top-1/2 flex size-[var(--domain-core-size)] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full',
                'focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--domain-picker-accent)]/40',
                'domain-picker-anim',
              )}
              style={{
                animation: `domain-core-in 620ms cubic-bezier(0.22, 1, 0.36, 1) ${CORE_DELAY_MS}ms both`,
              }}
            >
              <HubLogo hidden={!!centreDomain} />
              {centreDomain && <CentreIcon key={centreDomain.id} domain={centreDomain} />}
            </button>
            {ringDomains.map((domain, index) => (
              <DomainNode
                key={domain.id}
                domain={domain}
                index={index}
                angle={domainAngle(index, ringDomains.length)}
                isSelected={domain.id === selectedId}
                isActive={isLit(domain, hoveredId)}
                onSelect={() => pick(domain)}
                onHoverChange={(hovered) => hover(domain.id, hovered)}
                describedBy={shown?.id === domain.id ? panelId : undefined}
              />
            ))}
          </div>
          {/* the panel's room is kept while it shows nothing, so the ring never moves */}
          <div className="domain-picker-panel hidden w-[30rem] lg:block">
            {shown && (
              <DomainStatusPanel key={shown.id} id={panelId} domain={shown} status={shownStatus} />
            )}
          </div>
        </div>
        <p className="absolute inset-x-0 bottom-6 px-4 text-center text-sm text-[var(--domain-picker-fg-dim)]">
          {t(
            'domainPicker.hint',
            'Hover a domain to see its status · click a domain to open it · Esc to close',
          )}
        </p>
      </DialogBareContent>
    </Dialog>
  )
}
