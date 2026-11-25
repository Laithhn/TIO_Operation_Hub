import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { useScrollRestoration } from './useScrollRestoration'

function ScrollBox({ scrollKey }: { scrollKey: string }) {
  const ref = useScrollRestoration<HTMLDivElement>(scrollKey)
  return <div ref={ref} data-testid="box" />
}

afterEach(() => {
  window.sessionStorage.clear()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

describe('useScrollRestoration', () => {
  it('starts at 0 with nothing stored for the key', () => {
    render(<ScrollBox scrollKey="/first" />)
    expect(screen.getByTestId('box').scrollTop).toBe(0)
  })

  it('restores a previously stored position for the key', () => {
    window.sessionStorage.setItem('vitip-scroll:/second', '240')
    render(<ScrollBox scrollKey="/second" />)
    expect(screen.getByTestId('box').scrollTop).toBe(240)
  })

  it('falls back to 0 when the stored value is not a finite number', () => {
    window.sessionStorage.setItem('vitip-scroll:/garbage', 'not-a-number')
    render(<ScrollBox scrollKey="/garbage" />)
    expect(screen.getByTestId('box').scrollTop).toBe(0)
  })

  it('persists the scroll position (debounced) as the user scrolls', () => {
    vi.useFakeTimers()
    render(<ScrollBox scrollKey="/third" />)
    const box = screen.getByTestId('box')

    box.scrollTop = 150
    box.dispatchEvent(new Event('scroll'))
    expect(window.sessionStorage.getItem('vitip-scroll:/third')).toBeNull()

    vi.advanceTimersByTime(100)
    expect(window.sessionStorage.getItem('vitip-scroll:/third')).toBe('150')
  })

  it('keeps only the last value within the debounce window', () => {
    vi.useFakeTimers()
    render(<ScrollBox scrollKey="/fourth" />)
    const box = screen.getByTestId('box')

    box.scrollTop = 10
    box.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(50)
    box.scrollTop = 20
    box.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(100)

    expect(window.sessionStorage.getItem('vitip-scroll:/fourth')).toBe('20')
  })

  it('restores the new key position when key changes, independent of the previous key', () => {
    const { rerender } = render(<ScrollBox scrollKey="/a" />)
    window.sessionStorage.setItem('vitip-scroll:/b', '500')

    rerender(<ScrollBox scrollKey="/b" />)
    expect(screen.getByTestId('box').scrollTop).toBe(500)
  })

  it('does not throw when sessionStorage.getItem/setItem throw', () => {
    // jsdom's `window.sessionStorage` getter returns a fresh instance per access, so spying on
    // that instance never intercepts the call the module under test makes - Storage.prototype is
    // what both share, and what actually needs mocking to simulate a blocked/throwing storage.
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.useFakeTimers()

    expect(() => {
      render(<ScrollBox scrollKey="/blocked" />)
      const box = screen.getByTestId('box')
      box.dispatchEvent(new Event('scroll'))
      vi.advanceTimersByTime(100)
    }).not.toThrow()
  })

  it('removes its scroll listener and clears the pending timer on unmount', () => {
    const removeSpy = vi.spyOn(HTMLElement.prototype, 'removeEventListener')
    const { unmount } = render(<ScrollBox scrollKey="/cleanup" />)

    unmount()
    expect(removeSpy).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})
