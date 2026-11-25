import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { claimStorageKey, readPersisted } from '@/shared/lib'

export const NAV_DOCK_STORAGE_KEY = 'vitip-nav-dock'
claimStorageKey(NAV_DOCK_STORAGE_KEY)

/**
 * Where the top nav lives: docked in the header (the default), or dragged out and floating over
 * the page. A floating position is the centre of its logo as fractions (0-1) of the viewport, not
 * pixels, so it survives a window resize; `collapsed` hides the page names, leaving the logo;
 * `vertical` stacks the page names in a column instead of a row.
 */
export type NavDock =
  | { mode: 'header' }
  | { mode: 'floating'; x: number; y: number; collapsed: boolean; vertical: boolean }

const HEADER_DOCK: NavDock = { mode: 'header' }
const FRACTION = String.raw`(0(?:\.\d+)?|1(?:\.0+)?)`
const FLOATING_PATTERN = new RegExp(`^floating:${FRACTION},${FRACTION}(,c)?(,v)?$`)

export function serializeNavDock(dock: NavDock): string {
  if (dock.mode === 'header') return 'header'
  const flags = `${dock.collapsed ? ',c' : ''}${dock.vertical ? ',v' : ''}`
  return `floating:${dock.x},${dock.y}${flags}`
}

function isSerializedNavDock(value: string): value is string {
  return value === 'header' || FLOATING_PATTERN.test(value)
}

export function parseNavDock(value: string): NavDock {
  const match = FLOATING_PATTERN.exec(value)
  return match
    ? {
        mode: 'floating',
        x: Number(match[1]),
        y: Number(match[2]),
        collapsed: !!match[3],
        vertical: !!match[4],
      }
    : HEADER_DOCK
}

function clampFraction(value: number): number {
  return Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0
}

export interface NavDockState {
  dock: NavDock
}

const initialState: NavDockState = {
  dock: parseNavDock(readPersisted(NAV_DOCK_STORAGE_KEY, isSerializedNavDock, 'header')),
}

const navDockSlice = createSlice({
  name: 'navDock',
  initialState,
  reducers: {
    dockNavToHeader(state) {
      state.dock = HEADER_DOCK
    },
    /** Floats the nav with its logo centred at (x, y) - fractions of the viewport. Moving an
     * already-floating nav keeps its collapsed state and orientation; lifting it out of the header
     * starts it expanded and horizontal. */
    floatNavAt(state, action: PayloadAction<{ x: number; y: number }>) {
      const previous = state.dock.mode === 'floating' ? state.dock : null
      state.dock = {
        mode: 'floating',
        x: clampFraction(action.payload.x),
        y: clampFraction(action.payload.y),
        collapsed: previous?.collapsed ?? false,
        vertical: previous?.vertical ?? false,
      }
    },
    /** Hides/shows the floating nav's page names (the logo stays). No-op while docked. */
    toggleNavCollapsed(state) {
      if (state.dock.mode === 'floating') state.dock.collapsed = !state.dock.collapsed
    },
    /** Switches the floating nav's page names between a row and a column. No-op while docked. */
    toggleNavOrientation(state) {
      if (state.dock.mode === 'floating') state.dock.vertical = !state.dock.vertical
    },
  },
})

export const { dockNavToHeader, floatNavAt, toggleNavCollapsed, toggleNavOrientation } =
  navDockSlice.actions
export const navDockReducer = navDockSlice.reducer
