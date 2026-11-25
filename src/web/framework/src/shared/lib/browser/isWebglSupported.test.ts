import { afterEach, describe, expect, it, vi } from 'vitest'

// The module caches its result in module scope (support can't change
// mid-session), so each test re-imports a fresh copy via resetModules.
async function importFresh() {
  vi.resetModules()
  const mod = await import('./isWebglSupported')
  return mod.isWebglSupported
}

function stubCanvasGetContext(impl: (contextId: string, attributes?: unknown) => unknown) {
  const getContext = vi.fn(impl)
  const original = document.createElement.bind(document)
  vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
    if (tag === 'canvas') {
      return { getContext } as unknown as HTMLCanvasElement
    }
    return original(tag)
  })
  return getContext
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('isWebglSupported', () => {
  it('returns true when a webgl2 context is available, and caches the result', async () => {
    const isWebglSupported = await importFresh()
    const getContext = stubCanvasGetContext(() => ({}))

    expect(isWebglSupported()).toBe(true)
    expect(isWebglSupported()).toBe(true)

    // webgl2 succeeded on the first call; the second call hit the cache.
    expect(getContext).toHaveBeenCalledTimes(1)
  })

  it('returns false when no context is available at all', async () => {
    const isWebglSupported = await importFresh()
    const getContext = stubCanvasGetContext(() => null)

    expect(isWebglSupported()).toBe(false)
    expect(getContext).toHaveBeenCalledTimes(1)
  })

  // maplibre-gl v6 made WebGL2 mandatory - a WebGL1-only machine must now report unsupported
  // (and BaseMap degrade to Leaflet) rather than silently falling back to a context v6 can't use.
  it('returns false when only a webgl1 context is available, without falling back to it', async () => {
    const isWebglSupported = await importFresh()
    const getContext = stubCanvasGetContext((contextId) => (contextId === 'webgl' ? {} : null))

    expect(isWebglSupported()).toBe(false)
    expect(getContext).toHaveBeenCalledExactlyOnceWith('webgl2', {
      failIfMajorPerformanceCaveat: true,
    })
  })

  // A GPU-less machine (SwiftShader, a VM, RDP) would draw WebGL on the CPU - the browser refuses
  // a context when it's asked to fail on a major performance caveat, so BaseMap keeps Leaflet.
  it('returns false for software-only WebGL, asking for a hardware context', async () => {
    const isWebglSupported = await importFresh()
    const getContext = stubCanvasGetContext((_contextId, attributes) =>
      (attributes as WebGLContextAttributes | undefined)?.failIfMajorPerformanceCaveat ? null : {},
    )

    expect(isWebglSupported()).toBe(false)
    expect(getContext).toHaveBeenCalledWith('webgl2', { failIfMajorPerformanceCaveat: true })
  })

  it('returns false when getContext throws', async () => {
    const isWebglSupported = await importFresh()
    stubCanvasGetContext(() => {
      throw new Error('blocked')
    })

    expect(isWebglSupported()).toBe(false)
  })
})
