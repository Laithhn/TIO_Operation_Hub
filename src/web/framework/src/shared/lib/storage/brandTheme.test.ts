import { afterEach, describe, expect, it, vi } from 'vitest'
import { BRANDING_STORAGE_KEY, resolveBrandTheme, storedBrandTheme } from './brandTheme'

afterEach(() => {
  window.localStorage.clear()
  vi.unstubAllGlobals()
})

describe('brandTheme', () => {
  it("tells the theme the stored brand's default and whether it's locked", () => {
    expect(storedBrandTheme()).toEqual({ defaultMode: null, locked: false })

    window.localStorage.setItem(
      BRANDING_STORAGE_KEY,
      JSON.stringify({ defaultTheme: 'light', canChangeTheme: false }),
    )
    expect(storedBrandTheme()).toEqual({ defaultMode: 'light', locked: true })
  })

  it('ignores a stored brand without a valid theme choice, or that is not JSON', () => {
    window.localStorage.setItem(
      BRANDING_STORAGE_KEY,
      JSON.stringify({ defaultTheme: 'sepia', canChangeTheme: true }),
    )
    expect(storedBrandTheme()).toEqual({ defaultMode: null, locked: false })

    window.localStorage.setItem(BRANDING_STORAGE_KEY, '{')
    expect(storedBrandTheme()).toEqual({ defaultMode: null, locked: false })
  })

  it("resolves a brand's device theme from the OS setting", () => {
    const matchMedia = vi.fn().mockReturnValue({ matches: true })
    vi.stubGlobal('matchMedia', matchMedia)
    expect(resolveBrandTheme('device')).toBe('dark')
    matchMedia.mockReturnValue({ matches: false })
    expect(resolveBrandTheme('device')).toBe('light')
    expect(resolveBrandTheme('dark')).toBe('dark')
  })
})
