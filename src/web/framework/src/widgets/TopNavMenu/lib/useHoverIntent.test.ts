import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useHoverIntent } from './useHoverIntent'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useHoverIntent', () => {
  it('opens an area immediately', () => {
    const { result } = renderHook(() => useHoverIntent())

    act(() => result.current.openArea('a'))
    expect(result.current.openAreaId).toBe('a')
  })

  it('closes an area immediately via closeArea', () => {
    const { result } = renderHook(() => useHoverIntent())

    act(() => result.current.openArea('a'))
    act(() => result.current.closeArea())
    expect(result.current.openAreaId).toBeNull()
  })

  it('scheduleClose closes only after the delay, cancellable in the meantime', () => {
    const { result } = renderHook(() => useHoverIntent())

    act(() => result.current.openArea('a'))
    act(() => result.current.scheduleClose())
    expect(result.current.openAreaId).toBe('a')

    act(() => {
      vi.advanceTimersByTime(149)
    })
    expect(result.current.openAreaId).toBe('a')

    act(() => {
      vi.advanceTimersByTime(1)
    })
    expect(result.current.openAreaId).toBeNull()
  })

  it('cancelClose stops a pending scheduled close', () => {
    const { result } = renderHook(() => useHoverIntent())

    act(() => result.current.openArea('a'))
    act(() => result.current.scheduleClose())
    act(() => result.current.cancelClose())
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(result.current.openAreaId).toBe('a')
  })

  it('toggleArea opens a closed area and closes an already-open one', () => {
    const { result } = renderHook(() => useHoverIntent())

    act(() => result.current.toggleArea('a'))
    expect(result.current.openAreaId).toBe('a')

    act(() => result.current.toggleArea('a'))
    expect(result.current.openAreaId).toBeNull()
  })

  it('toggleArea switches straight to a different area', () => {
    const { result } = renderHook(() => useHoverIntent())

    act(() => result.current.toggleArea('a'))
    act(() => result.current.toggleArea('b'))
    expect(result.current.openAreaId).toBe('b')
  })
})
