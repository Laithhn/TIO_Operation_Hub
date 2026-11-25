export interface ErrorReportContext {
  [key: string]: unknown
}

/**
 * Single seam every error path in the app reports through: React error
 * boundaries, the RTK Query error-logging middleware, and global
 * window.onerror/unhandledrejection listeners. No real provider (Sentry etc.)
 * is wired up yet - this only logs in dev - but every call site is already
 * routed through here, so plugging one in later is a one-file change instead
 * of hunting down every catch block/componentDidCatch in the app.
 */
export function reportError(error: unknown, context?: ErrorReportContext): void {
  if (import.meta.env.DEV) {
    console.error('[reportError]', error, context)
  }
}
