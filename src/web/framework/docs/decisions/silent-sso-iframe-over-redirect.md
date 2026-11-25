---
decided: 2026-09-01
---

# Try a silent SSO iframe before falling back to a full-page redirect on session restore

## Context and Problem Statement

The refresh token lives in `authClient`'s in-memory store only, so it's gone after a hard reload —
`useAuthBootstrap`'s `resolveBootSession()` finds no session via `getUser()`. Before this decision
that always meant `ProtectedRoute` bounced to `/login` and `LoginRedirect` auto-started
`signinRedirect()`, which — even with the Keycloak SSO cookie still alive — bounced the browser's
URL bar out to the realm and back for two full document loads. An earlier note on this same
question had explicitly considered and rejected a silent iframe: "it needs `SameSite=None; Secure`
third-party cookies and is fragile, for no benefit over the redirect here."

## Considered Options

- Keep the full-page redirect for every session restore (the status quo the earlier note left in
  place)
- A silent SSO iframe (`prompt=none` against the authorize endpoint), reversing the earlier
  rejection
- A server-side session/BFF pattern, avoiding the client-side restore problem entirely

## Decision Outcome

Chosen: **the silent iframe**, reversing the earlier decision after verifying against the real
realm that both of its premises were wrong. The realm's session cookie already ships
`SameSite=None; Secure`, and a `prompt=none` authorize request never renders Keycloak's login page
at all, so the login page's own `X-Frame-Options`/`frame-ancestors` clickjacking defenses (which
only apply to a _rendered_ login page) never come into play — a `prompt=none` request answers with
a bare 302, framable or not. The BFF option was out of scope: `one-app`'s `One.Bff.Api` is a JWT
Bearer resource server by design, not a session-cookie BFF, and changing that is a far larger
architectural move than fixing a redirect flash.

`resolveBootSession()` now tries `authClient.trySilentSsoSignin()` — skipped on `/auth/callback` and
`/login`, where it would race the real code exchange or `LoginRedirect`'s own auto-redirect — before
giving up: a hidden iframe against the authorize endpoint, landing on the static
`public/silent-callback.html` (never the React app — `silent_redirect_uri` is set explicitly rather
than left to default to `redirect_uri`, which is exactly the bug this setting avoids). Bounded to 3
seconds so a failed probe adds no more than that before falling through to the pre-existing
behavior; `AUTH_SILENT_SSO`/`env.silentSso` is a real kill switch (default on) for a deployment
whose realm/CSP can't support it — see `CLAUDE.md`'s Auth section for the full mechanics, including
the realm-side redirect-URI registration prerequisite and the dev-proxy interaction.

## Consequences

- Good: a hard reload with a live Keycloak SSO cookie shows no visible login screen at all, where it
  previously bounced the URL bar out to the realm and back for two document loads every time.
- Good: the 3-second bound is a ceiling, not typical latency — a clean `login_required` answer (no
  SSO cookie) resolves in well under a second.
- Bad: a probe that never completes at all (blocked third-party cookies, a CSP block, an
  unregistered/misconfigured redirect URI, a dev-only self-signed certificate) burns the full 3
  seconds on every single refresh before falling through — confirmed hitting exactly this against
  the lab realm during development, from a redirect-URI registration gap. `AUTH_SILENT_SSO` exists
  because of this cost, not despite it.
- Bad: this reopened a framing-header decision that had been made for other reasons — see
  `csp-drop-upgrade-insecure-requests.md` and `CLAUDE.md`'s Auth section for the `X-Frame-Options`/
  `frame-ancestors` loosening this required.
