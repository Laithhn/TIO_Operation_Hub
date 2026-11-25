import { readPersisted } from './persistedStorage'

/**
 * localStorage key for the published brand (`entities/branding` claims and writes it) - until
 * there's a branding API it lives in the browser. Also read by `public/theme-init.js`, which
 * mirrors this key. The theme's part of the brand is read here, in shared, so the theme can start
 * from it without depending on the branding entity (and the UI that entity pulls in).
 */
export const BRANDING_STORAGE_KEY = 'vitip-branding'

/** A brand's theme choice; `device` follows the OS setting. */
export type BrandTheme = 'light' | 'dark' | 'device'

interface StoredBrandTheme {
  readonly defaultTheme: BrandTheme
  readonly canChangeTheme: boolean
}

function isStoredBrandTheme(value: string): value is string {
  try {
    const brand = JSON.parse(value) as Partial<StoredBrandTheme> | null
    return (
      (brand?.defaultTheme === 'light' ||
        brand?.defaultTheme === 'dark' ||
        brand?.defaultTheme === 'device') &&
      typeof brand.canChangeTheme === 'boolean'
    )
  } catch {
    return false
  }
}

/** A brand's theme choice resolved to a mode - `device` follows the OS setting. */
export function resolveBrandTheme(theme: BrandTheme): 'light' | 'dark' {
  if (theme !== 'device') return theme
  const prefersDark =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches
  return prefersDark ? 'dark' : 'light'
}

/**
 * The stored brand's say in the theme: the mode a user starts in (null = the product default), and
 * whether it's locked. Read straight from storage, for the theme's initial state.
 */
export function storedBrandTheme(): { defaultMode: 'light' | 'dark' | null; locked: boolean } {
  const stored = readPersisted(BRANDING_STORAGE_KEY, isStoredBrandTheme, '')
  if (!stored) return { defaultMode: null, locked: false }
  const brand = JSON.parse(stored) as StoredBrandTheme
  return { defaultMode: resolveBrandTheme(brand.defaultTheme), locked: !brand.canChangeTheme }
}
