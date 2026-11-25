import { afterEach, describe, expect, it, vi } from 'vitest'
import { reportError } from './reportError'
import { installGlobalErrorReporting } from './installGlobalErrorReporting'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('reportError', () => {
  it('logs the error and context to console.error in dev', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const error = new Error('boom')

    reportError(error, { source: 'test' })

    expect(spy).toHaveBeenCalledWith('[reportError]', error, { source: 'test' })
  })

  it('accepts a missing context', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

    reportError('plain string error')

    expect(spy).toHaveBeenCalledWith('[reportError]', 'plain string error', undefined)
  })
})

describe('installGlobalErrorReporting', () => {
  it('reports window "error" events, preferring event.error over event.message', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    installGlobalErrorReporting()

    const error = new Error('uncaught')
    window.dispatchEvent(new ErrorEvent('error', { error, message: 'uncaught' }))

    expect(spy).toHaveBeenCalledWith('[reportError]', error, { source: 'window.onerror' })
  })

  it('falls back to event.message when the error event carries no error object', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    installGlobalErrorReporting()

    window.dispatchEvent(new ErrorEvent('error', { message: 'script error' }))

    expect(spy).toHaveBeenCalledWith('[reportError]', 'script error', {
      source: 'window.onerror',
    })
  })

  it('reports unhandled promise rejections with their reason', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    installGlobalErrorReporting()

    // jsdom has no PromiseRejectionEvent constructor - a plain event with a
    // `reason` property matches what the listener actually reads.
    const event = new Event('unhandledrejection') as Event & { reason: unknown }
    event.reason = 'rejected!'
    window.dispatchEvent(event)

    expect(spy).toHaveBeenCalledWith('[reportError]', 'rejected!', {
      source: 'unhandledrejection',
    })
  })
})
