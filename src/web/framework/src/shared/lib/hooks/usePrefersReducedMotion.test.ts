import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { usePrefersReducedMotion } from './usePrefersReducedMotion'

/** src/test/setup.ts stubs matchMedia to always report `matches: false` with no-op listener
 * methods - override it per-test here to exercise the true/change branches. */
function stubMatchMedia(initialMatches: boolean) {
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  const mql = {
    matches: initialMatches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn((_event: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.add(listener)
    }),
    removeEventListener: vi.fn((_event: string, listener: (event: MediaQueryListEvent) => void) => {
      listeners.delete(listener)
    }),
  }
  vi.spyOn(window, 'matchMedia').mockReturnValue(mql as unknown as MediaQueryList)
  return {
    change: (matches: boolean) => {
      listeners.forEach((listener) => listener({ matches } as MediaQueryListEvent))
    },
    listeners,
    mql,
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('usePrefersReducedMotion', () => {
  it('reflects the initial matchMedia value', () => {
    stubMatchMedia(true)
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(true)
  })

  it('defaults to false when the user has not requested reduced motion', () => {
    stubMatchMedia(false)
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)
  })

  it('updates when the media query change event fires', () => {
    const { change } = stubMatchMedia(false)
    const { result } = renderHook(() => usePrefersReducedMotion())
    expect(result.current).toBe(false)

    act(() => change(true))
    expect(result.current).toBe(true)
  })

  it('removes its change listener on unmount', () => {
    const { listeners, mql } = stubMatchMedia(false)
    const { unmount } = renderHook(() => usePrefersReducedMotion())
    expect(mql.addEventListener).toHaveBeenCalledTimes(1)
    expect(listeners.size).toBe(1)

    unmount()
    expect(mql.removeEventListener).toHaveBeenCalledTimes(1)
    expect(listeners.size).toBe(0)
  })
})
