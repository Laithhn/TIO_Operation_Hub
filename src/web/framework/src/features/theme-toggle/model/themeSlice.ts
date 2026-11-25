import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { claimStorageKey, readPersisted, storedBrandTheme } from '@/shared/lib'

export type ThemeMode = 'light' | 'dark'

/**
 * localStorage key for the persisted theme choice. Also hardcoded in the framework's
 * `public/theme-init.js` (a dependency-free pre-paint script that can't import this) - a test
 * next to this slice keeps the two in sync.
 */
export const THEME_STORAGE_KEY = 'vitip-theme'
claimStorageKey(THEME_STORAGE_KEY)

function isThemeMode(value: string): value is ThemeMode {
  return value === 'light' || value === 'dark'
}

function getInitialMode(): ThemeMode {
  // Dark is the product default - a published brand can set another (`device` follows the OS), and
  // can lock it. Otherwise an explicit user choice (persisted via usePersistedWrite in useTheme.ts)
  // wins, and a fresh visit ignores the OS prefers-color-scheme.
  const brand = storedBrandTheme()
  const fallback = brand.defaultMode ?? 'dark'
  if (brand.locked) return fallback
  return readPersisted(THEME_STORAGE_KEY, isThemeMode, fallback)
}

export interface ThemeState {
  mode: ThemeMode
}

const initialState: ThemeState = {
  mode: getInitialMode(),
}

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    setMode(state, action: PayloadAction<ThemeMode>) {
      state.mode = action.payload
    },
    toggleMode(state) {
      state.mode = state.mode === 'light' ? 'dark' : 'light'
    },
  },
})

export const { setMode, toggleMode } = themeSlice.actions
export const themeReducer = themeSlice.reducer
