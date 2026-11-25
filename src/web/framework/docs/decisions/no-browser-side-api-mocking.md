---
decided: 2026-09-01
---

# Run MSW in Vitest/Node only — never a browser Service Worker

## Context and Problem Statement

`pnpm dev` previously ran an MSW Service Worker (`src/shared/api/mocks/{handlers,browser}.ts` +
`enableApiMocking()` in `main.tsx`) that mocked `GET /me`, so a developer could work on the app
without a live backend. A Service Worker, once installed, intercepts **every** fetch a controlled
page makes — not just the ones it has handlers for. This silently broke the real Keycloak OIDC
discovery and token exchange calls it was supposed to merely pass through, despite
`onUnhandledRequest: 'bypass'` being set: confirmed by the identical `fetch()` succeeding with no
Service Worker controlling the page and failing with one present.

## Considered Options

- Keep the Service Worker, tune `onUnhandledRequest`/handler patterns further to exclude Keycloak's
  endpoints
- Scope the Service Worker to specific paths only (e.g. `/me`), not the whole origin
- Remove browser-side mocking entirely; run `pnpm dev` against a real backend and real Keycloak
  always

## Decision Outcome

Chosen: **removed entirely (V2.2.1).** `onUnhandledRequest: 'bypass'` was already the "don't touch
what you have no handler for" setting, and it still wasn't enough — a Service Worker's interception
happens at the network layer, ahead of anything MSW's own handler-matching logic can decide, so a
scoping fix inside MSW's configuration couldn't close the gap. Scoping the worker to specific paths
was rejected for the same structural reason: a Service Worker registers for an origin, not a path
allowlist a browser enforces on your behalf.

`AUTH_MODE=mock` (`shared/config/env.ts`) remains the one place a fake session is still needed — for
Vitest and Playwright, which have no live Keycloak to talk to and aren't real browser navigations a
Service Worker's interception model was ever suited for in the first place. `src/test/mocks/
{handlers,server}.ts` runs MSW in Node via `msw/node`'s `setupServer` — the only place MSW runs in
this project now.

## Consequences

- Good: `pnpm dev` always talks to a real backend and real Keycloak — no more silent, hard-to-
  diagnose interference between a mock layer and the real OIDC flow it wasn't meant to touch.
- Good: one mocking mechanism (Node-only MSW) instead of two overlapping ones with different
  interception models.
- Bad: a developer without a reachable backend can no longer run the interactive app against fake
  data — `pnpm dev` now genuinely requires a live `one-app` backend and a reachable Keycloak realm.
