# Decisions

Architecture Decision Records for `@vitip/web-framework` — closed decisions, kept with the
alternatives that were considered and rejected, so a question isn't re-litigated from scratch the
next time it comes up. Format and the practice itself are ported from an audit of VITRONIC's legacy
`VtWebGuiFramework` (V1.16.8): _"Consult `decisions/` before proposing a toolchain change... — look
here before attempting another upgrade."_

`CLAUDE.md` states the current rule in one line and links here for the _why_; this file carries the
context, the options that were weighed, and the price actually paid — read `CLAUDE.md` for what to
do, read a record here for why it's done that way.

## Template

```markdown
---
decided: YYYY-MM-DD
---

# <Decision, stated as the outcome>

## Context and Problem Statement

<What forced the decision — a bug, an incident, a constraint discovered the hard way.>

## Considered Options

- <Option A>
- <Option B, chosen>

## Decision Outcome

Chosen: **<option>**. <Why, in enough detail that the reasoning is reusable, not just the
conclusion.>

## Consequences

- Good: <what this buys>
- Bad: <the honest cost — a decision with no downside doesn't need a record>
```

A row is never deleted once written — a decision that gets reversed later gets a new record instead,
with the old one marked superseded and left in place. Keep rejected options with their why-not: they
prove the space was explored and stop the same alternative from being proposed again with no new
information.

## Index

The `decided:` date on each record below is when it was **written** (this corpus's first batch,
V1.16.8) — the underlying decision was made earlier, in the consuming application, at the version
noted in each record's own text; that history predates this corpus and isn't reconstructed here.

| Record                                                                                      | Summary                                                                                                                                         |
| ------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| [pnpm-exec-nested-checkout-trap](pnpm-exec-nested-checkout-trap.md)                         | `.npmrc`/husky call `node_modules/.bin/...` directly, never `pnpm exec`, inside a nested `framework/` checkout                                  |
| [no-browser-side-api-mocking](no-browser-side-api-mocking.md)                               | MSW runs in Vitest/Node only; a `pnpm dev` Service Worker silently broke real Keycloak calls                                                    |
| [wcag-composite-brand-colors](wcag-composite-brand-colors.md)                               | Three semantic tokens composite two existing brand colors instead of introducing a new hue, to clear WCAG AA contrast                           |
| [silent-sso-iframe-over-redirect](silent-sso-iframe-over-redirect.md)                       | Session restore tries a hidden `prompt=none` iframe before falling back to a full-page redirect                                                 |
| [csp-drop-upgrade-insecure-requests](csp-drop-upgrade-insecure-requests.md)                 | Removed the CSP directive that was silently rewriting the silent-SSO iframe's `http://` redirect to `https://`                                  |
| [datatable-infinite-scroll-over-legacy-port](datatable-infinite-scroll-over-legacy-port.md) | `DataTable` gets an append-only infinite mode later, not a port of VtWebGuiFramework's hand-rolled sliding-window table                         |
| [storybook-in-repo-isolated-subpackage](storybook-in-repo-isolated-subpackage.md)           | Storybook lives in this repo as an isolated `storybook/` pnpm workspace sub-package, never installed into an application's `node_modules`       |
| [top-nav-shell-over-sidebar](top-nav-shell-over-sidebar.md)                                 | V1.18.0's horizontal top-nav shell replaced the desktop sidebar rail; `chromeless` now means full-bleed content under the chrome, not no chrome |

This is a first batch, not an exhaustive backfill — more of `CLAUDE.md`'s existing inline rationale
migrates here over time as it's touched, the same way the legacy corpus grew.
