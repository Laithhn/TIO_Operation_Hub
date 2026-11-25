import { describe, expect, it } from 'vitest'
// Vite's `?raw` import (typed by vite/client, see vite-env.d.ts) loads a file's contents as a
// plain string - used here instead of node:fs because src/ has no Node types (by design: this is
// browser app code), and because it works identically under both Vitest and a real build.
import oidcClientBundle from 'oidc-client-ts?raw'
import silentCallbackSource from '../../../public/silent-callback.js?raw'

/**
 * public/silent-callback.js hand-writes the postMessage payload oidc-client-ts's hidden-iframe
 * flow expects to receive back from its silent_redirect_uri (see authClient.ts) - it can't import
 * the library's own sender because oidc-client-ts does not publicly export the class that builds
 * this message (`IFrameWindow`/`AbstractChildWindow` are internal to the package's bundle), and
 * the whole point of a hand-written static page is to avoid loading the library (or the React
 * app) into the hidden iframe at all.
 *
 * That means the message shape is a library implementation detail this repo depends on without
 * the type system's help. This test pins it: it reads the installed package's own bundle and
 * asserts the `source: 'oidc-client'` string oidc-client-ts's parent-side listener matches on is
 * still there, so a version bump that renames it fails CI here instead of silently degrading
 * every production refresh back to the full Keycloak redirect (the failure mode is safe - just
 * back to today's behavior - but it should be a loud, obvious regression, not a silent one).
 */
describe('public/silent-callback.js payload contract', () => {
  it('matches the message source string oidc-client-ts listens for', () => {
    expect(oidcClientBundle).toMatch(/messageSource\s*=\s*["']oidc-client["']/)
    expect(silentCallbackSource).toContain("source: 'oidc-client'")
  })
})
