import { reportError } from './reportError'

/**
 * Catches errors React's own error boundary can't see: exceptions thrown
 * outside a render pass (event handlers React doesn't wrap, timers, etc.)
 * and unhandled promise rejections. Call once at app startup.
 */
export function installGlobalErrorReporting(): void {
  window.addEventListener('error', (event) => {
    reportError(event.error ?? event.message, { source: 'window.onerror' })
  })

  window.addEventListener('unhandledrejection', (event) => {
    reportError(event.reason, { source: 'unhandledrejection' })
  })
}
