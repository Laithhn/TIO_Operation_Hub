import { isRejectedWithValue, type Middleware } from '@reduxjs/toolkit'
import { reportError } from '@/shared/lib'

/**
 * Central RTK Query error-reporting hook. `baseApi.baseQuery` (baseQueryWithReauth)
 * already handles 401/refresh; this middleware only observes every other
 * rejected query/mutation across all injected endpoints - the recommended RTK
 * Query pattern for logging, rather than adding a try/catch to each caller.
 */
export const rtkQueryErrorLogger: Middleware = () => (next) => (action) => {
  if (isRejectedWithValue(action)) {
    reportError(action.payload, { type: action.type })
  }
  return next(action)
}
