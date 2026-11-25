import { createContext, useContext, type ReactNode } from 'react'

/**
 * Which copy of the rail draws the slot: the open rail, the collapsed strip, or the open rail the
 * strip shows over the page while a mouse hovers it.
 */
export type SectionRailView = 'open' | 'collapsed' | 'peek'

/**
 * The application's content at the top of the section rail, above its search - drawn once per
 * view, so it can show a full row in the open rail and an icon in the strip. The rail adds no
 * divider of its own: the content draws one when it shows something. Its box is `relative`, so
 * an `absolute inset-0` element of the content covers the whole rail (e.g. a drop target).
 */
export type SectionRailTop = (view: SectionRailView) => ReactNode

export const SectionRailTopContext = createContext<SectionRailTop | null>(null)

export function useSectionRailTop() {
  return useContext(SectionRailTopContext)
}
