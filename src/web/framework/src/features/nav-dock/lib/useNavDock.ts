import { useDispatch, useSelector } from 'react-redux'
import { usePersistedWrite } from '@/shared/lib'
import {
  NAV_DOCK_STORAGE_KEY,
  dockNavToHeader,
  floatNavAt,
  serializeNavDock,
  toggleNavCollapsed,
  toggleNavOrientation,
  type NavDockState,
} from '../model/navDockSlice'

type StateWithNavDock = { navDock: NavDockState }

/**
 * Whether the top nav is docked in the header or floating over the page (dragged out by the user
 * - see TopNavMenu), and whether a floating nav's page names are collapsed. Persisted like the
 * other nav preferences.
 */
export function useNavDock() {
  const dock = useSelector((state: StateWithNavDock) => state.navDock.dock)
  const dispatch = useDispatch()

  usePersistedWrite(NAV_DOCK_STORAGE_KEY, serializeNavDock(dock))

  return {
    dock,
    dockToHeader: () => dispatch(dockNavToHeader()),
    /** `x`/`y`: the logo's centre as fractions (0-1) of the viewport; out-of-range values clamp. */
    floatAt: (x: number, y: number) => dispatch(floatNavAt({ x, y })),
    toggleCollapsed: () => dispatch(toggleNavCollapsed()),
    toggleOrientation: () => dispatch(toggleNavOrientation()),
  }
}
