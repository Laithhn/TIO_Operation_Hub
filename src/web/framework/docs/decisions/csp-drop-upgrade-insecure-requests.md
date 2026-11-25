---
decided: 2026-09-01
---

# Remove the CSP's `upgrade-insecure-requests` directive

## Context and Problem Statement

Building the silent-SSO iframe (`silent-sso-iframe-over-redirect.md`) surfaced a bug with no visible
error at all: against this repo's own `pnpm docker:up` container, Keycloak correctly redirected the
iframe back to `http://localhost:8090/silent-callback.html` with a real authorization code, but the
browser silently rewrote that to `https://localhost:8090/...` first — and nothing listens on HTTPS
on that port, so the request failed and the probe timed out on every refresh. It looked identical to
the redirect-URI-registration failure the same feature can also hit, for a completely different
reason, which made it expensive to diagnose. The cause: the CSP's `upgrade-insecure-requests`
directive rewrites any `http://` URL the page references to `https://` before fetching it, including
the iframe's own redirect target. `pnpm dev` never shows this class of bug, since Vite's dev server
sends no CSP header at all — it only appears once a real CSP is in front of the app.

## Considered Options

- Keep the directive, and instead run every environment (including plain-HTTP internal deployments)
  behind HTTPS so nothing needs upgrading
- Keep the directive, and special-case the silent-callback iframe's URL to bypass it
- Remove the directive entirely

## Decision Outcome

Chosen: **remove it entirely.** Forcing every deployment onto HTTPS was rejected outright — this
platform explicitly supports plain-HTTP internal deployments (see the Deployment environment hard
rule), and the directive's own justification assumes HTTPS is available to upgrade _to_, which isn't
guaranteed here. A per-URL bypass isn't a real CSP mechanism (`upgrade-insecure-requests` has no
exception list), so it would have meant abandoning the directive in substance while pretending to
keep it.

The directive was providing **no real protection to begin with**: on an all-HTTP deployment there is
nothing to upgrade (the whole origin is `http://`); on a genuine end-to-end HTTPS deployment it's a
no-op, since every URL this app references is already derived from `window.location.origin` and
therefore already carries the page's own scheme. It was removed from
`nginx-security-headers.conf.template`, and `scripts/check-security-headers.ts` now asserts its
absence so it can't quietly come back.

## Consequences

- Good: the silent-SSO iframe (and any other same-origin request this app makes) resolves against
  whatever scheme the deployment actually uses, with no silent scheme-rewrite in the way.
- Good: removing a directive that provided no real protection costs nothing security-wise — it isn't
  a trade-off, since the directive's stated purpose (upgrading a mixed HTTP reference on an HTTPS
  page) never applied to this app's URLs in the first place.
- Bad: removing it required loosening two other, genuinely protective headers as a side effect —
  `X-Frame-Options` went `DENY` → `SAMEORIGIN` and CSP's `frame-ancestors` went `'none'` → `'self'`,
  plus a new `frame-src` scoped to the Keycloak authority's origin — needed for the silent-SSO
  iframe itself to be embeddable at all. Neither is a clickjacking regression on its own (only
  same-origin content can frame this app now, where before nothing could), but it's a second,
  coupled change that has to be understood together with this one — see `CLAUDE.md`'s Auth section.
