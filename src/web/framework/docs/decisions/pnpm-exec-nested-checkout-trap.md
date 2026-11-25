---
decided: 2026-09-01
---

# Never run `pnpm exec` (or `pnpm install`) inside a nested `framework/` checkout

## Context and Problem Statement

This package is consumed by an application (e.g. `one-web`) from source, attached at `framework/`
as a git submodule. `pnpm-workspace.yaml`'s presence in this repo makes any pnpm process started
inside it treat this directory as its own workspace root — independent of where it's actually
checked out. A husky pre-commit hook running `pnpm exec lint-staged` from inside a nested
`framework/` checkout re-installed 758 packages into a standalone `node_modules` there, confirmed
directly.

## Considered Options

- Run hooks and scripts via `pnpm exec <tool>`, as is conventional
- Call the tool binaries directly, bypassing `pnpm exec`
- Remove `pnpm-workspace.yaml` from this repo so it can't be mistaken for a workspace root

## Decision Outcome

Chosen: **call `node_modules/.bin/<tool>` (or `node <package entry>`) directly, never `pnpm exec`.**
`.npmrc` additionally pins `verify-deps-before-run=false`, which covers `pnpm run` specifically —
`pnpm exec` ignores that guard regardless, which is what makes it the trap: it isn't only husky
hooks that spawn it, anything that does (a Playwright `webServer` command, a script) re-installs a
standalone `node_modules` inside `framework/` the moment it runs with that directory as `cwd`.

Removing `pnpm-workspace.yaml` was rejected: this repo is also developed and published standalone
(its own git repo, its own CI pipeline), where the workspace file is genuinely load-bearing — the
trap only exists in the _nested_ case, and the file can't know which case it's in.

## Consequences

- Good: this package can be developed standalone (its own `pnpm install`, own workspace file) and
  consumed nested with zero risk of a stray `pnpm exec` clobbering the application's install layout.
- Good: the failure mode, once known, is easy to spot in a diff (`pnpm exec` appearing anywhere a
  command runs with this directory as `cwd`) — future scripts and hooks are written to avoid it from
  the start rather than discovered by a broken install.
- Bad: every contributor has to remember this repo-specific gotcha; `pnpm exec` works everywhere
  else in a normal pnpm workspace, which makes the one place it doesn't easy to reach for out of
  habit. `pnpm --filter @vitip/web-framework run <script>` from the application root is the
  supported nested equivalent — see `CLAUDE.md`'s framework-specific rules.
