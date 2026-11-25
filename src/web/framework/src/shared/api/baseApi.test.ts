import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { configureStore, type Reducer } from '@reduxjs/toolkit'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { env } from '@/shared/config'
import { onAuthLogout } from '@/shared/lib'
import { baseApi } from './baseApi'
import { setAccessToken } from './tokenStorage'
import { authClient } from './authClient'

const testApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    probe: build.query<{ ok: boolean }, void>({ query: () => '/probe' }),
  }),
  overrideExisting: true,
})

function createStore() {
  return configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer as Reducer },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  })
}

async function fetchProbe(store: ReturnType<typeof createStore>) {
  return store.dispatch(testApi.endpoints.probe.initiate(undefined, { forceRefetch: true }))
}

beforeEach(() => {
  setAccessToken(null)
})

afterEach(() => {
  setAccessToken(null)
  vi.restoreAllMocks()
})

describe('baseApi silent renewal-on-401', () => {
  it('attaches the in-memory access token as a bearer header', async () => {
    setAccessToken('token-1')
    let seenAuthorization: string | null = null
    server.use(
      http.get(`${env.apiBaseUrl}/probe`, ({ request }) => {
        seenAuthorization = request.headers.get('authorization')
        return HttpResponse.json({ ok: true })
      }),
    )

    const result = await fetchProbe(createStore())

    expect(result.data).toEqual({ ok: true })
    expect(seenAuthorization).toBe('Bearer token-1')
  })

  it('sends the CSRF header on every request', async () => {
    let seenHeader: string | null = null
    server.use(
      http.get(`${env.apiBaseUrl}/probe`, ({ request }) => {
        seenHeader = request.headers.get('X-Requested-With')
        return HttpResponse.json({ ok: true })
      }),
    )

    await fetchProbe(createStore())

    expect(seenHeader).toBe('XMLHttpRequest')
  })

  it('renews the token via authClient.signinSilent() on a 401 and retries the original request', async () => {
    setAccessToken('expired-token')
    vi.spyOn(authClient, 'signinSilent').mockResolvedValue({ accessToken: 'fresh-token' })
    let probeCalls = 0
    server.use(
      http.get(`${env.apiBaseUrl}/probe`, ({ request }) => {
        probeCalls += 1
        if (request.headers.get('authorization') === 'Bearer fresh-token') {
          return HttpResponse.json({ ok: true })
        }
        return new HttpResponse(null, { status: 401 })
      }),
    )

    const result = await fetchProbe(createStore())

    expect(result.data).toEqual({ ok: true })
    expect(probeCalls).toBe(2)
  })

  it('emits auth:logout when renewal fails for a session that had a token', async () => {
    setAccessToken('expired-token')
    vi.spyOn(authClient, 'signinSilent').mockResolvedValue(null)
    const onLogout = vi.fn()
    const unsubscribe = onAuthLogout(onLogout)
    server.use(http.get(`${env.apiBaseUrl}/probe`, () => new HttpResponse(null, { status: 401 })))

    const result = await fetchProbe(createStore())

    expect(result.error).toMatchObject({ status: 401 })
    expect(onLogout).toHaveBeenCalledTimes(1)
    unsubscribe()
  })

  it('does not emit auth:logout when there was never a token (fresh visitor probe)', async () => {
    vi.spyOn(authClient, 'signinSilent').mockResolvedValue(null)
    const onLogout = vi.fn()
    const unsubscribe = onAuthLogout(onLogout)
    server.use(http.get(`${env.apiBaseUrl}/probe`, () => new HttpResponse(null, { status: 401 })))

    const result = await fetchProbe(createStore())

    expect(result.error).toMatchObject({ status: 401 })
    expect(onLogout).not.toHaveBeenCalled()
    unsubscribe()
  })
})
