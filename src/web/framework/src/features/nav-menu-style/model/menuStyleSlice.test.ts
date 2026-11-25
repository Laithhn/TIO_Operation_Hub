import { afterEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'vitip-menu-style'

async function importMenuStyleSlice() {
  vi.resetModules()
  return import('./menuStyleSlice')
}

afterEach(() => {
  window.localStorage.clear()
})

describe('menuStyleSlice', () => {
  it('toggleMenuStyle flips expanded to windowed and back', async () => {
    const { menuStyleReducer, toggleMenuStyle } = await importMenuStyleSlice()
    const expanded = menuStyleReducer(undefined, { type: '@@INIT' })
    expect(expanded.style).toBe('expanded')

    const windowed = menuStyleReducer(expanded, toggleMenuStyle())
    expect(windowed.style).toBe('windowed')
    expect(menuStyleReducer(windowed, toggleMenuStyle()).style).toBe('expanded')
  })

  it('uses the persisted style over the expanded default', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'windowed')
    const { menuStyleReducer } = await importMenuStyleSlice()
    expect(menuStyleReducer(undefined, { type: '@@INIT' }).style).toBe('windowed')
  })

  it('falls back to expanded when the persisted value is not a valid style', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'garbage')
    const { menuStyleReducer } = await importMenuStyleSlice()
    expect(menuStyleReducer(undefined, { type: '@@INIT' }).style).toBe('expanded')
  })

  it('defaults to expanded with no window (SSR-shaped) at all', async () => {
    const originalWindow = globalThis.window
    // @ts-expect-error -- deliberately simulating a non-browser environment.
    delete globalThis.window
    try {
      const { menuStyleReducer } = await importMenuStyleSlice()
      expect(menuStyleReducer(undefined, { type: '@@INIT' }).style).toBe('expanded')
    } finally {
      globalThis.window = originalWindow
    }
  })
})
