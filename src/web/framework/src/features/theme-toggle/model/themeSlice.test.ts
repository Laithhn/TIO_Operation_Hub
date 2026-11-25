import { afterEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'vitip-theme'

async function importThemeSlice() {
  vi.resetModules()
  return import('./themeSlice')
}

afterEach(() => {
  window.localStorage.clear()
})

describe('themeSlice reducers', () => {
  it('setMode sets the mode directly', async () => {
    const { themeReducer, setMode } = await importThemeSlice()
    const state = themeReducer(undefined, setMode('light'))
    expect(state.mode).toBe('light')
  })

  it('toggleMode flips light to dark and dark to light', async () => {
    const { themeReducer, setMode, toggleMode } = await importThemeSlice()
    const light = themeReducer(undefined, setMode('light'))
    expect(themeReducer(light, toggleMode()).mode).toBe('dark')

    const dark = themeReducer(undefined, setMode('dark'))
    expect(themeReducer(dark, toggleMode()).mode).toBe('light')
  })
})

describe('getInitialMode (module load)', () => {
  it('defaults to dark with no persisted value', async () => {
    const { themeReducer } = await importThemeSlice()
    expect(themeReducer(undefined, { type: '@@INIT' }).mode).toBe('dark')
  })

  it('uses the persisted value over the dark default', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'light')
    const { themeReducer } = await importThemeSlice()
    expect(themeReducer(undefined, { type: '@@INIT' }).mode).toBe('light')
  })

  it('falls back to dark when the persisted value is not a valid mode', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'garbage')
    const { themeReducer } = await importThemeSlice()
    expect(themeReducer(undefined, { type: '@@INIT' }).mode).toBe('dark')
  })

  it('defaults to dark with no window (SSR-shaped) at all', async () => {
    const originalWindow = globalThis.window
    // @ts-expect-error -- deliberately simulating a non-browser environment.
    delete globalThis.window
    try {
      const { themeReducer } = await importThemeSlice()
      expect(themeReducer(undefined, { type: '@@INIT' }).mode).toBe('dark')
    } finally {
      globalThis.window = originalWindow
    }
  })
})

describe('getInitialMode with a published brand', () => {
  const brand = (canChangeTheme: boolean) =>
    JSON.stringify({
      version: 1,
      name: 'Tahakom',
      centreLogo: null,
      favicon: null,
      footerText: '© Tahakom',
      poweredBy: false,
      showUserName: false,
      vars: { light: {}, dark: {} },
      defaultTheme: 'light',
      canChangeTheme,
    })

  it("starts in the brand's default, and a user's own choice still wins", async () => {
    window.localStorage.setItem('vitip-branding', brand(true))
    let slice = await importThemeSlice()
    expect(slice.themeReducer(undefined, { type: '@@INIT' }).mode).toBe('light')

    window.localStorage.setItem(STORAGE_KEY, 'dark')
    slice = await importThemeSlice()
    expect(slice.themeReducer(undefined, { type: '@@INIT' }).mode).toBe('dark')
  })

  it("keeps everyone on the brand's theme when it's locked", async () => {
    window.localStorage.setItem(STORAGE_KEY, 'dark')
    window.localStorage.setItem('vitip-branding', brand(false))
    const { themeReducer } = await importThemeSlice()
    expect(themeReducer(undefined, { type: '@@INIT' }).mode).toBe('light')
  })
})
