import { describe, expect, it } from 'vitest'
import script from '../../../../public/theme-init.js?raw'
import { BRANDING_STORAGE_KEY } from '@/shared/lib'
import { THEME_STORAGE_KEY } from './themeSlice'

// public/theme-init.js runs before the app bundle to stamp data-theme on <html> (see the Theming
// rule in CLAUDE.md), so it's a dependency-free classic script that hardcodes the storage keys and
// the dark default - this pins them to the slices they must mirror. (`?raw` import, same as
// silentCallbackContract.test.ts - the browser-typed test project has no node:fs.)
describe('public/theme-init.js', () => {
  it('reads the same localStorage key as themeSlice', () => {
    expect(script).toContain(`getItem('${THEME_STORAGE_KEY}')`)
  })

  it('reads the published brand from the same key as the branding slice', () => {
    expect(script).toContain(`getItem('${BRANDING_STORAGE_KEY}')`)
  })

  it('defaults to dark, like getInitialMode()', () => {
    expect(script).toMatch(/fallback = 'dark'/)
  })
})
