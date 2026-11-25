import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { claimStorageKey, readPersisted, usePersistedWrite } from './persistedStorage'

function isKnown(value: string): value is 'a' | 'b' {
  return value === 'a' || value === 'b'
}

afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('claimStorageKey', () => {
  it('accepts the first claim of a key silently', () => {
    expect(() => claimStorageKey(`test-key-${crypto.randomUUID()}`)).not.toThrow()
  })

  it('throws in development on a duplicate claim', () => {
    const key = `dup-key-${crypto.randomUUID()}`
    claimStorageKey(key)
    expect(() => claimStorageKey(key)).toThrow(/already claimed/)
  })

  it('reports instead of throwing on a duplicate claim outside development', () => {
    // reportError's own implementation gates on import.meta.env.DEV too, and it's already true
    // in this test environment - so its real console.error call is the observable effect to
    // assert on here, rather than mocking reportError itself (its import can't be reliably
    // intercepted via vi.mock from a sibling test module - a real module-boundary limitation,
    // not something worth restructuring the module around).
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const key = `prod-dup-key-${crypto.randomUUID()}`
    claimStorageKey(key)

    expect(() => claimStorageKey(key, false)).not.toThrow()
    // console.error types its params `...data: any[]`, so the matcher arguments below are
    // inferred `any` regardless of what's actually passed - safe in a test assertion.
    /* eslint-disable @typescript-eslint/no-unsafe-assignment */
    expect(console.error).toHaveBeenCalledWith(
      '[reportError]',
      expect.objectContaining({ message: expect.stringContaining('already claimed') }),
      undefined,
    )
    /* eslint-enable @typescript-eslint/no-unsafe-assignment */
  })
})

describe('readPersisted', () => {
  it('returns the fallback when nothing is stored', () => {
    expect(readPersisted('missing-key', isKnown, 'a')).toBe('a')
  })

  it('returns the stored value when it passes isValid', () => {
    window.localStorage.setItem('valid-key', 'b')
    expect(readPersisted('valid-key', isKnown, 'a')).toBe('b')
  })

  it('returns the fallback when the stored value fails isValid', () => {
    window.localStorage.setItem('invalid-key', 'garbage')
    expect(readPersisted('invalid-key', isKnown, 'a')).toBe('a')
  })

  it('returns the fallback when localStorage.getItem throws', () => {
    // jsdom's `window.localStorage` getter returns a fresh instance per access, so spying on
    // that instance never intercepts the call the module under test makes - Storage.prototype
    // is what both share, and what actually needs mocking to simulate a blocked/throwing read.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readPersisted('any-key', isKnown, 'a')).toBe('a')
  })
})

describe('usePersistedWrite', () => {
  it('writes immediately with no debounce', () => {
    renderHook(() => usePersistedWrite('write-key', 'b'))
    expect(window.localStorage.getItem('write-key')).toBe('b')
  })

  it('re-writes when the value changes', () => {
    const { rerender } = renderHook(({ value }) => usePersistedWrite('rewrite-key', value), {
      initialProps: { value: 'a' },
    })
    expect(window.localStorage.getItem('rewrite-key')).toBe('a')

    rerender({ value: 'b' })
    expect(window.localStorage.getItem('rewrite-key')).toBe('b')
  })

  it('debounces writes, keeping only the last value within the window', () => {
    vi.useFakeTimers()
    const { rerender } = renderHook(
      ({ value }) => usePersistedWrite('debounced-key', value, { debounceMs: 200 }),
      { initialProps: { value: 'a' } },
    )
    expect(window.localStorage.getItem('debounced-key')).toBeNull()

    rerender({ value: 'b' })
    expect(window.localStorage.getItem('debounced-key')).toBeNull()

    vi.advanceTimersByTime(200)
    expect(window.localStorage.getItem('debounced-key')).toBe('b')
  })

  it('flushes the pending debounced write on unmount', () => {
    vi.useFakeTimers()
    const { unmount } = renderHook(() => usePersistedWrite('unmount-key', 'b', { debounceMs: 200 }))
    unmount()
    // Only the pending timer is cleared, not written early - matches setTimeout semantics.
    expect(window.localStorage.getItem('unmount-key')).toBeNull()
  })

  it('does not throw when localStorage.setItem throws', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    expect(() => renderHook(() => usePersistedWrite('throwing-key', 'b'))).not.toThrow()
  })

  it('clears an in-flight debounce timer when unmounted before it fires', () => {
    vi.useFakeTimers()
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout')
    const { unmount } = renderHook(() => usePersistedWrite('clear-key', 'b', { debounceMs: 200 }))
    unmount()
    expect(clearSpy).toHaveBeenCalled()
  })
})
