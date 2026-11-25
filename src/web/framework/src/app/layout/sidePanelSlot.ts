import { createContext, useContext, type ReactNode } from 'react'

/**
 * The application's side panel: drawn by AppLayout at the end edge of the page, beside it and
 * under the header - in the row with the section rail, so the page narrows to make room for it
 * instead of lying under it (e.g. an assistant docked to the side, as a browser's side panel).
 * The application decides when it shows anything; an empty slot takes no room.
 */
export const SidePanelContext = createContext<ReactNode>(null)

export function useSidePanel(): ReactNode {
  return useContext(SidePanelContext)
}
