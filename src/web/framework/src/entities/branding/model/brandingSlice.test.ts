import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PublishedBranding } from './brandingSlice'

const BRAND: PublishedBranding = {
  version: 2,
  name: 'Tahakom',
  centreLogo: null,
  favicon: null,
  footerText: '© Tahakom',
  poweredBy: true,
  showUserName: false,
  vars: { light: { '--header-bg': '#6A083D' }, dark: {} },
  defaultTheme: 'light',
  canChangeTheme: false,
}

async function importSlice() {
  vi.resetModules()
  return import('./brandingSlice')
}

afterEach(() => {
  window.localStorage.clear()
})

describe('brandingSlice', () => {
  it('starts with the product look, then publishes and clears a brand', async () => {
    const { brandingReducer, publishBranding, clearBranding } = await importSlice()
    const start = brandingReducer(undefined, { type: '@@INIT' })
    expect(start.published).toBeNull()
    const branded = brandingReducer(start, publishBranding(BRAND))
    expect(branded.published).toEqual(BRAND)
    expect(brandingReducer(branded, clearBranding()).published).toBeNull()
  })

  it('starts from a stored brand, and ignores a malformed one', async () => {
    window.localStorage.setItem('vitip-branding', JSON.stringify(BRAND))
    let slice = await importSlice()
    expect(slice.brandingReducer(undefined, { type: '@@INIT' }).published).toEqual(BRAND)

    window.localStorage.setItem('vitip-branding', '{"version":1}')
    slice = await importSlice()
    expect(slice.brandingReducer(undefined, { type: '@@INIT' }).published).toBeNull()
  })

  it('accepts only a brand with its theme and colour fields', async () => {
    const { isPublishedBranding } = await importSlice()
    expect(isPublishedBranding(BRAND)).toBe(true)
    expect(isPublishedBranding({ ...BRAND, defaultTheme: 'sepia' })).toBe(false)
    expect(isPublishedBranding({ ...BRAND, vars: null })).toBe(false)
    expect(isPublishedBranding(null)).toBe(false)
  })

  it('ignores a stored value that is not JSON', async () => {
    window.localStorage.setItem('vitip-branding', '{')
    const { brandingReducer } = await importSlice()
    expect(brandingReducer(undefined, { type: '@@INIT' }).published).toBeNull()
  })
})
