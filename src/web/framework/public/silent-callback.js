// Landing page for the hidden prompt=none SSO iframe (UserManager's silent_redirect_uri, see
// src/shared/api/authClient.ts). Deliberately NOT the React app and NOT an oidc-client-ts bundle:
// this must run in a few milliseconds, and re-booting the whole SPA in a hidden iframe is exactly
// the failure this explicit silent_redirect_uri exists to prevent (the default, unset value is
// redirect_uri itself - see authClient.ts's comment on silent_redirect_uri for what that causes).
//
// The message shape below is oidc-client-ts's own iframe protocol (its AbstractChildWindow parent
// listener expects { source: 'oidc-client', url, keepOpen }) - not invented here. It's pinned by
// src/shared/api/silentCallbackContract.test.ts, which asserts the installed package still uses
// this exact source string, so a library upgrade that changes it fails CI instead of silently
// degrading every refresh back to the full Keycloak redirect.
;(function () {
  if (window.parent === window) return
  window.parent.postMessage(
    { source: 'oidc-client', url: window.location.href, keepOpen: false },
    window.location.origin,
  )
})()
