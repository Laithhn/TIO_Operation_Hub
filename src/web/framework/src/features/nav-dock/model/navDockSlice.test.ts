import { afterEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'vitip-nav-dock'

async function importNavDockSlice() {
  vi.resetModules()
  return import('./navDockSlice')
}

afterEach(() => {
  window.localStorage.clear()
})

describe('navDockSlice', () => {
  it('defaults to docked in the header', async () => {
    const { navDockReducer } = await importNavDockSlice()
    expect(navDockReducer(undefined, { type: '@@INIT' }).dock).toEqual({ mode: 'header' })
  })

  it('floats at a clamped position and docks back', async () => {
    const { navDockReducer, floatNavAt, dockNavToHeader } = await importNavDockSlice()
    const floating = navDockReducer(undefined, floatNavAt({ x: 1.4, y: -0.2 }))
    expect(floating.dock).toEqual({
      mode: 'floating',
      x: 1,
      y: 0,
      collapsed: false,
      vertical: false,
    })
    expect(navDockReducer(floating, dockNavToHeader()).dock).toEqual({ mode: 'header' })
  })

  it('collapses and expands only while floating, keeping the state across moves', async () => {
    const { navDockReducer, floatNavAt, toggleNavCollapsed } = await importNavDockSlice()
    const docked = navDockReducer(undefined, toggleNavCollapsed())
    expect(docked.dock).toEqual({ mode: 'header' })

    const collapsed = navDockReducer(
      navDockReducer(docked, floatNavAt({ x: 0.2, y: 0.2 })),
      toggleNavCollapsed(),
    )
    expect(collapsed.dock).toMatchObject({ collapsed: true })
    expect(navDockReducer(collapsed, floatNavAt({ x: 0.8, y: 0.3 })).dock).toMatchObject({
      x: 0.8,
      collapsed: true,
    })
    expect(navDockReducer(collapsed, toggleNavCollapsed()).dock).toMatchObject({
      collapsed: false,
      vertical: false,
    })
  })

  it('switches orientation only while floating, keeping it across moves', async () => {
    const { navDockReducer, floatNavAt, toggleNavOrientation } = await importNavDockSlice()
    expect(navDockReducer(undefined, toggleNavOrientation()).dock).toEqual({ mode: 'header' })

    const vertical = navDockReducer(
      navDockReducer(undefined, floatNavAt({ x: 0.2, y: 0.2 })),
      toggleNavOrientation(),
    )
    expect(vertical.dock).toMatchObject({ vertical: true })
    expect(navDockReducer(vertical, floatNavAt({ x: 0.7, y: 0.6 })).dock).toMatchObject({
      vertical: true,
    })
  })

  it('treats a non-finite position as the origin', async () => {
    const { navDockReducer, floatNavAt } = await importNavDockSlice()
    expect(navDockReducer(undefined, floatNavAt({ x: Number.NaN, y: 0.5 })).dock).toEqual({
      mode: 'floating',
      x: 0,
      y: 0.5,
      collapsed: false,
      vertical: false,
    })
  })

  it('uses a persisted floating position', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'floating:0.25,0.75,c,v')
    const { navDockReducer } = await importNavDockSlice()
    expect(navDockReducer(undefined, { type: '@@INIT' }).dock).toEqual({
      mode: 'floating',
      x: 0.25,
      y: 0.75,
      collapsed: true,
      vertical: true,
    })
  })

  it('falls back to the header when the persisted value is invalid', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'floating:2,abc')
    const { navDockReducer } = await importNavDockSlice()
    expect(navDockReducer(undefined, { type: '@@INIT' }).dock).toEqual({ mode: 'header' })
  })

  it('round-trips through serialize/parse', async () => {
    const { parseNavDock, serializeNavDock } = await importNavDockSlice()
    expect(
      parseNavDock(
        serializeNavDock({ mode: 'floating', x: 0.5, y: 1, collapsed: true, vertical: true }),
      ),
    ).toEqual({ mode: 'floating', x: 0.5, y: 1, collapsed: true, vertical: true })
    expect(
      parseNavDock(
        serializeNavDock({ mode: 'floating', x: 0.5, y: 1, collapsed: false, vertical: true }),
      ),
    ).toMatchObject({ collapsed: false, vertical: true })
    expect(parseNavDock(serializeNavDock({ mode: 'header' }))).toEqual({ mode: 'header' })
  })

  it('defaults to the header with no window (SSR-shaped) at all', async () => {
    const originalWindow = globalThis.window
    // @ts-expect-error - simulating a non-browser environment
    delete globalThis.window
    try {
      const { navDockReducer } = await importNavDockSlice()
      expect(navDockReducer(undefined, { type: '@@INIT' }).dock).toEqual({ mode: 'header' })
    } finally {
      globalThis.window = originalWindow
    }
  })
})
