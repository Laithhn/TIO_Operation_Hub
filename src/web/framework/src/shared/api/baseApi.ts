import { createApi, fetchBaseQuery, type BaseQueryFn } from '@reduxjs/toolkit/query/react'
import type { FetchArgs, FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import { Mutex } from 'async-mutex'
import { env } from '@/shared/config'
import { getAccessToken, setAccessToken } from './tokenStorage'
import { authClient } from './authClient'
import { emitAuthLogout } from '@/shared/lib'

// Prevents concurrent requests from each firing their own token renewal.
const refreshMutex = new Mutex()

const rawBaseQuery = fetchBaseQuery({
  baseUrl: env.apiBaseUrl,
  prepareHeaders: (headers) => {
    const token = getAccessToken()
    if (token) headers.set('authorization', `Bearer ${token}`)
    // Required on every mutating /api/* request by the backend's CSRF middleware (a plain
    // cross-site form post or simple cross-origin fetch can't set a custom header). Harmless to
    // send on GETs too, so it's set unconditionally here rather than per-request.
    headers.set('X-Requested-With', 'XMLHttpRequest')
    return headers
  },
})

/**
 * Wraps fetchBaseQuery: on 401, attempts a single silent token renewal via authClient.signinSilent()
 * (guarded by a mutex so parallel requests don't all trigger their own renewal), then retries the
 * original request. signinSilent() only works within the current page lifetime - the refresh
 * token lives in the OIDC client's in-memory store and is lost on reload, so on a fresh page load
 * it simply rejects/returns null, which is expected, not an error condition. If renewal fails,
 * emits 'auth:logout' for features/auth to handle and surfaces the original error - useAuthBootstrap
 * then sends the user through authClient.signinRedirect() to re-establish a session.
 */
const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  await refreshMutex.waitForUnlock()
  let result = await rawBaseQuery(args, api, extraOptions)

  if (result.error?.status === 401) {
    // A request that never had an access token to begin with (e.g. the useAuthBootstrap /me
    // probe on a fresh page load, before any session exists) isn't a "logout" if renewal also
    // fails - there was nothing to log out of. Only requests that held a token before this 401
    // represent a session that actually expired.
    const hadAccessToken = getAccessToken() !== null
    if (!refreshMutex.isLocked()) {
      const release = await refreshMutex.acquire()
      try {
        const session = await authClient.signinSilent()
        if (session) {
          setAccessToken(session.accessToken)
          result = await rawBaseQuery(args, api, extraOptions)
        } else {
          setAccessToken(null)
          if (hadAccessToken) emitAuthLogout()
        }
      } finally {
        release()
      }
    } else {
      await refreshMutex.waitForUnlock()
      result = await rawBaseQuery(args, api, extraOptions)
    }
  }

  return result
}

/**
 * Single RTK Query base API. Entities/features inject their own endpoints
 * via baseApi.injectEndpoints() instead of creating separate createApi
 * instances, so caching/tags are shared across the whole app.
 */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['User', 'Menu', 'Permissions'],
  endpoints: () => ({}),
})
