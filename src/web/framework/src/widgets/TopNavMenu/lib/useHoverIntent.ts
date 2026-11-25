import { useCallback, useRef, useState } from 'react'

const CLOSE_DELAY_MS = 150

/**
 * Hover/focus-intent open state for the submenu bar: opening is immediate (so the panel feels
 * responsive to a deliberate hover/focus/click), closing is delayed so the pointer has time to
 * travel from the trigger into the panel itself without the submenu vanishing mid-transit.
 * Extracted out of TopNavMenu to keep its own cognitive complexity down (CLAUDE.md's Sonar-clean
 * hard rule) - the same reason FloatingNavMenu keeps its own open/close orchestration in named
 * functions rather than inlined effects.
 */
export function useHoverIntent() {
  const [openAreaId, setOpenAreaId] = useState<string | null>(null)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }, [])

  const openArea = useCallback(
    (areaId: string) => {
      cancelClose()
      setOpenAreaId(areaId)
    },
    [cancelClose],
  )

  const closeArea = useCallback(() => {
    cancelClose()
    setOpenAreaId(null)
  }, [cancelClose])

  const scheduleClose = useCallback(() => {
    cancelClose()
    closeTimerRef.current = setTimeout(() => setOpenAreaId(null), CLOSE_DELAY_MS)
  }, [cancelClose])

  const toggleArea = useCallback(
    (areaId: string) => {
      if (openAreaId === areaId) {
        closeArea()
      } else {
        openArea(areaId)
      }
    },
    [openAreaId, closeArea, openArea],
  )

  return { openAreaId, openArea, closeArea, scheduleClose, cancelClose, toggleArea }
}
