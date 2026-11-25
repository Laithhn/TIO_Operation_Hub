import { describe, expect, it, vi } from 'vitest'
import { emitAuthLogout, onAuthLogout } from './authEvents'

describe('authEvents', () => {
  it('notifies a subscribed listener when a logout is emitted', () => {
    const listener = vi.fn()
    const unsubscribe = onAuthLogout(listener)

    emitAuthLogout()

    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  it('supports multiple independent subscribers', () => {
    const first = vi.fn()
    const second = vi.fn()
    const unsubscribeFirst = onAuthLogout(first)
    const unsubscribeSecond = onAuthLogout(second)

    emitAuthLogout()

    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
    unsubscribeFirst()
    unsubscribeSecond()
  })

  it('stops notifying after the returned unsubscribe is called', () => {
    const listener = vi.fn()
    const unsubscribe = onAuthLogout(listener)

    unsubscribe()
    emitAuthLogout()

    expect(listener).not.toHaveBeenCalled()
  })
})
