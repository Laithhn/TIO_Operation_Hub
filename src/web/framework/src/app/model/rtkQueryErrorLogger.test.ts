import { afterEach, describe, expect, it, vi } from 'vitest'
import { rtkQueryErrorLogger } from './rtkQueryErrorLogger'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('rtkQueryErrorLogger', () => {
  it('reports the payload and action type for a rejectedWithValue action', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const next = vi.fn((action: unknown) => action)
    const action = {
      type: 'baseApi/executeQuery/rejected',
      payload: { status: 500 },
      meta: { requestId: 'abc123', requestStatus: 'rejected', rejectedWithValue: true },
    }

    const result = rtkQueryErrorLogger({} as never)(next)(action)

    expect(spy).toHaveBeenCalledWith('[reportError]', action.payload, { type: action.type })
    expect(next).toHaveBeenCalledWith(action)
    expect(result).toBe(action)
  })

  it('passes a non-rejected action through without reporting', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const next = vi.fn((action: unknown) => action)
    const action = { type: 'some/other/action' }

    const result = rtkQueryErrorLogger({} as never)(next)(action)

    expect(spy).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledWith(action)
    expect(result).toBe(action)
  })
})
