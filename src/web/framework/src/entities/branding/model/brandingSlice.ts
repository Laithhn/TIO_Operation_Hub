import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { BRANDING_STORAGE_KEY, claimStorageKey, readPersisted, type BrandTheme } from '@/shared/lib'

/** A CSS custom property name, e.g. `--header-bg`. */
type CssVar = `--${string}`

/**
 * An organisation's published brand, resolved for the shell: everything is final - colours as CSS
 * custom properties per theme, images as data URLs - so the framework only applies it. The admin
 * screen that edits it (an application page) works out the values.
 */
export interface PublishedBranding {
  /** Bumped on every publish. */
  readonly version: number
  /** The header wordmark's text in place of the product name; null keeps the product wordmark. */
  readonly name: string | null
  /** Shown in the header's centre circle instead of the product mark; a data URL. */
  readonly centreLogo: string | null
  /** The browser tab icon; a data URL. */
  readonly favicon: string | null
  /** Replaces the company name at the start of the footer. */
  readonly footerText: string | null
  /** Adds "Powered by …" after the footer text. */
  readonly poweredBy: boolean
  /** Shows the signed-in user's name next to their avatar. */
  readonly showUserName: boolean
  /** Theme tokens to override in light mode (`:root`) and dark mode (`[data-theme='dark']`). */
  readonly vars: {
    readonly light: Readonly<Record<CssVar, string>>
    readonly dark: Readonly<Record<CssVar, string>>
  }
  /** The theme a user sees before they've chosen one; `device` follows the OS setting. */
  readonly defaultTheme: BrandTheme
  /** Whether users may switch the theme themselves. */
  readonly canChangeTheme: boolean
}

// The key lives in shared (with the theme's read of it) - this slice owns and claims it.
claimStorageKey(BRANDING_STORAGE_KEY)

/** True for a stored value shaped like a published brand (enough to apply it safely). */
export function isPublishedBranding(value: unknown): value is PublishedBranding {
  if (typeof value !== 'object' || value === null) return false
  const brand = value as Partial<PublishedBranding>
  return (
    typeof brand.version === 'number' &&
    typeof brand.vars === 'object' &&
    brand.vars !== null &&
    typeof brand.vars.light === 'object' &&
    typeof brand.vars.dark === 'object' &&
    (brand.defaultTheme === 'light' ||
      brand.defaultTheme === 'dark' ||
      brand.defaultTheme === 'device') &&
    typeof brand.canChangeTheme === 'boolean'
  )
}

function isStoredBranding(value: string): value is string {
  try {
    return isPublishedBranding(JSON.parse(value))
  } catch {
    return false
  }
}

function readStoredBranding(): PublishedBranding | null {
  const stored = readPersisted(BRANDING_STORAGE_KEY, isStoredBranding, '')
  return stored ? (JSON.parse(stored) as PublishedBranding) : null
}

export interface BrandingState {
  /** null = the product's own look. */
  readonly published: PublishedBranding | null
  /**
   * A draft brand shown in the shell instead of the published one - only in this browser, only
   * while the admin previews it; never stored. null = no preview.
   */
  readonly preview: PublishedBranding | null
}

const initialState: BrandingState = { published: readStoredBranding(), preview: null }

const brandingSlice = createSlice({
  name: 'branding',
  initialState,
  reducers: {
    publishBranding(state, action: PayloadAction<PublishedBranding>) {
      state.published = action.payload
    },
    /** Back to the product's own look. */
    clearBranding(state) {
      state.published = null
    },
    /** Shows a draft brand in the shell (null ends the preview). */
    previewBranding(state, action: PayloadAction<PublishedBranding | null>) {
      state.preview = action.payload
    },
  },
})

export const { publishBranding, clearBranding, previewBranding } = brandingSlice.actions
export const brandingReducer = brandingSlice.reducer
