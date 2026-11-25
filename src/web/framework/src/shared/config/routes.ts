/**
 * The only route paths referenced from more than one file. Everything else is
 * either declared once in `app/router/appRoutes.ts`/`createFrameworkRouter.tsx` (and navigated to via the
 * login API's menu - see the Dynamic menu security rule in CLAUDE.md) or a
 * relative navigation. Add a path here only when a second file genuinely needs
 * it - this is not a static page registry.
 */
export const ROUTES = {
  home: '/',
  login: '/login',
  // Not a page (no pageRoute() entry) - the OIDC redirect target that exchanges the Keycloak
  // authorization code for tokens. Referenced by both authClient.ts (redirect-URI default) and
  // app/router/index.tsx, which is the "second file genuinely needs it" bar this file documents.
  authCallback: '/auth/callback',
} as const
