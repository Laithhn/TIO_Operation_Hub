# Vendored VITIP.ONE framework

`framework/` is **`@vitip/web-framework` 2.8.0**, copied unmodified from the VITIP.ONE repository.

| Item | Value |
|---|---|
| Source | `https://gitlab.com/Vitronic.ae/vitip.one.git`, folder `framework/` |
| Commit | `48b887e57d5472c53fc510caf0256051405bf4e4` |
| Tree hash of `framework/` at that commit | `997af6a92dfac2eec947e73031a7efa8d738f9fc` |
| Copied | 24 Nov 2026 with `git archive 48b887e framework`, without `framework/storybook` (an isolated sub-package that only runs from a standalone framework clone) |
| Licence | Internal VITRONIC code (`"private": true`); third-party dependencies are MIT/Apache-2.0/BSD/ISC |

Rules:

- Never edit files under `framework/`. Gaps are closed in the hub's own `src/` through the framework's public seams; each is listed in `docs/framework-migration/KNOWN_ISSUES.md`.
- Never run `pnpm install` inside `framework/`; install from `src/web`.
- To upgrade: re-copy `framework/` from the new VITIP.ONE commit, bump the `workspace:` pin in `package.json` to the new `framework/package.json` version, run `pnpm install` and `pnpm check-framework-pin`, and update this table.
- The framework's canonical repository is `one-web-framework`; switch to a git submodule when it is reachable from the hub's network.
