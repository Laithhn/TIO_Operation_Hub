import { afterEach, describe, expect, it, vi } from 'vitest'

// `env` resolves everything at module load, and other test files (or this file's own module
// graph) may have already imported it before window.__ENV__ is set here - reset the module
// registry immediately before each fresh import, not just afterwards, or the dynamic import
// below can resolve to an already-evaluated cached instance.
async function importEnv() {
  vi.resetModules()
  return import('./env')
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete window.__ENV__
  vi.resetModules()
})

describe('env', () => {
  it('prefers a runtime window.__ENV__ value over the build-time default', async () => {
    window.__ENV__ = { API_BASE_URL: 'https://runtime.example.test/api' }
    const { env } = await importEnv()
    expect(env.apiBaseUrl).toBe('https://runtime.example.test/api')
  })

  it('falls back to the build-time/default value when window.__ENV__ has no override', async () => {
    window.__ENV__ = {}
    const { env } = await importEnv()
    expect(env.apiBaseUrl).toBe('http://localhost:5000/api/v1')
  })

  it('degrades an unrecognized MAP_BASE_LAYER to "osm"', async () => {
    window.__ENV__ = { MAP_BASE_LAYER: 'not-a-real-layer' }
    const { env } = await importEnv()
    expect(env.mapBaseLayer).toBe('osm')
  })

  it('degrades an unrecognized AUTH_MODE to "keycloak"', async () => {
    window.__ENV__ = { AUTH_MODE: 'not-a-real-mode' }
    const { env } = await importEnv()
    expect(env.authMode).toBe('keycloak')
  })

  it('defaults silentSso to true when unset', async () => {
    window.__ENV__ = {}
    const { env } = await importEnv()
    expect(env.silentSso).toBe(true)
  })

  it('disables silentSso only on the literal string "false"', async () => {
    window.__ENV__ = { AUTH_SILENT_SSO: 'false' }
    const { env } = await importEnv()
    expect(env.silentSso).toBe(false)
  })

  it('fails open on an AUTH_SILENT_SSO typo, keeping the probe on', async () => {
    window.__ENV__ = { AUTH_SILENT_SSO: 'nope' }
    const { env } = await importEnv()
    expect(env.silentSso).toBe(true)
  })

  it('resolves the redirect URIs with no window (SSR-shaped) fallback', async () => {
    const originalWindow = globalThis.window
    // @ts-expect-error -- deliberately simulating a non-browser environment for readValue's
    // `typeof window !== 'undefined'` guard.
    delete globalThis.window
    try {
      const { env } = await importEnv()
      expect(env.keycloakRedirectUri).toBe('/auth/callback')
      expect(env.keycloakPostLogoutRedirectUri).toBe('/login')
    } finally {
      globalThis.window = originalWindow
    }
  })
})
