/**
 * The Figma hub's ring and needles, for any number of domains. Each domain is its own white piece:
 * its arc of the ring round the logo, and at each of its two edges a needle standing on that arc
 * with a square corner, tapering to a closed point. Between two domains a gap runs out through the
 * ring and up between their needles - so the ring is broken at each pair of needles, and the pair
 * spreads slightly apart towards their tips.
 *
 * Units are the landing SVG's (its logo is a disc of radius {@link HUB_LOGO_RADIUS}), centred on
 * the logo: x right, y down, angles in degrees clockwise from the +x axis (CSS `rotate()`'s).
 */

/** The logo disc's radius - the unit everything else is measured against. */
export const HUB_LOGO_RADIUS = 42
/** Inner and outer radius of the ring band round the logo. */
const RING_INNER = 54.5
const RING_OUTER = 56.5
/** How far out a needle's tip reaches. */
export const HUB_NEEDLE_TIP = 115
/** A needle's width where it stands on the ring. */
const NEEDLE_BASE_WIDTH = 2.4
/** How far a needle's tip sits from the line between two domains - so a pair spreads apart
 * outward. */
const NEEDLE_TIP_INSET = 2.2
/** Half the gap between two domains' pieces - through the ring, and between their needles at it.
 * The full gap is about a needle's width. */
const HALF_GAP = 1.2

interface Point {
  readonly x: number
  readonly y: number
}

/** The point `radius` out along `angle`, moved `inset` towards the inside of the sector - `side`
 * +1 for a sector edge whose inside lies clockwise of it, -1 for one whose inside lies anticlockwise. */
function edgePoint(angle: number, radius: number, inset: number, side: 1 | -1): Point {
  const radians = (angle * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  return {
    x: radius * cos - side * inset * sin,
    y: radius * sin + side * inset * cos,
  }
}

function fmt({ x, y }: Point): string {
  return `${x.toFixed(2)} ${y.toFixed(2)}`
}

/** The corners of the needle on one edge of a sector: its tip, where its gap side cuts down
 * through the ring, and where its inner side meets the ring's outer edge. */
function needleCorners(angle: number, side: 1 | -1) {
  return {
    tip: edgePoint(angle, HUB_NEEDLE_TIP, HALF_GAP + NEEDLE_TIP_INSET, side),
    ringInner: edgePoint(angle, RING_INNER, HALF_GAP, side),
    ringOuter: edgePoint(angle, RING_OUTER, HALF_GAP + NEEDLE_BASE_WIDTH, side),
  }
}

function sectorEdges(centerAngle: number, span: number) {
  return {
    start: needleCorners(centerAngle - span / 2, 1),
    end: needleCorners(centerAngle + span / 2, -1),
    largeArc: span > 180 ? 1 : 0,
  }
}

/**
 * The white piece of the domain centred on `centerAngle`, `span` degrees wide: up its first
 * needle's gap side to the tip, down its inner side to the ring, along the ring's outer arc, up the
 * second needle's inner side to its tip, down its gap side through the ring, and back along the
 * ring's inner arc.
 */
export function sectorBorderPath(centerAngle: number, span: number): string {
  const { start, end, largeArc } = sectorEdges(centerAngle, span)
  return [
    `M ${fmt(start.ringInner)}`,
    `L ${fmt(start.tip)}`,
    `L ${fmt(start.ringOuter)}`,
    `A ${RING_OUTER} ${RING_OUTER} 0 ${largeArc} 1 ${fmt(end.ringOuter)}`,
    `L ${fmt(end.tip)}`,
    `L ${fmt(end.ringInner)}`,
    `A ${RING_INNER} ${RING_INNER} 0 ${largeArc} 0 ${fmt(start.ringInner)}`,
    'Z',
  ].join(' ')
}

/**
 * The area inside that piece, beyond the ring - between the inner sides of its two needles, out to
 * their tips. The hover glow fills it, so it never crosses a pair of needles.
 */
export function sectorWedgePath(centerAngle: number, span: number): string {
  const { start, end, largeArc } = sectorEdges(centerAngle, span)
  return [
    `M ${fmt(start.ringOuter)}`,
    `L ${fmt(start.tip)}`,
    `A ${HUB_NEEDLE_TIP} ${HUB_NEEDLE_TIP} 0 ${largeArc} 1 ${fmt(end.tip)}`,
    `L ${fmt(end.ringOuter)}`,
    `A ${RING_OUTER} ${RING_OUTER} 0 ${largeArc} 0 ${fmt(start.ringOuter)}`,
    'Z',
  ].join(' ')
}

/** Where the glow starts fading, as a share of the needle tip's radius - at the ring. */
export const HUB_WEDGE_FADE_START = RING_OUTER / HUB_NEEDLE_TIP
