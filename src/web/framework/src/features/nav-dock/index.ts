export {
  navDockReducer,
  dockNavToHeader,
  floatNavAt,
  toggleNavCollapsed,
  toggleNavOrientation,
} from './model/navDockSlice'
export type { NavDock, NavDockState } from './model/navDockSlice'
export { useNavDock } from './lib/useNavDock'
