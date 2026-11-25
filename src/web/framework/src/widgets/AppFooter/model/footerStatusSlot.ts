import { createContext, useContext, type ReactNode } from 'react'

/**
 * The application's own status cells in the footer (e.g. import / services / tasks counters),
 * rendered between the company name and the user - only while a user is signed in. Set once by
 * `createFrameworkRouter({ footerStatus })`; usually an element rendering `FooterStatusBar`.
 */
export const FooterStatusSlotContext = createContext<ReactNode>(null)

export function useFooterStatusSlot(): ReactNode {
  return useContext(FooterStatusSlotContext)
}
