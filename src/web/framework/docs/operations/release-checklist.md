# Release checklist

There is no separate "cut a release" step for this package — every change _is_ a release, landed
in one commit here. What has real steps, and a real way to get it wrong, is the two-repo dance a
change triggers when an application (e.g. `one-web`) consumes this package as a pinned git
submodule: a framework change that isn't followed through into the application leaves the two out
of sync, caught only later by `pnpm install` (workspace-pin mismatch) or `pnpm check-framework-pin`
(submodule-pointer mismatch) — annoying at the point it's caught, free to avoid by following the
steps in order. Shape ported from an audit of VITRONIC's legacy `VtWebGuiFramework`, whose own
release checklist is a numbered, executable document rather than prose scattered across several
files.

## In this repo (`@vitip/web-framework`)

1. Make the change.
2. Bump `package.json`'s `"version"` — patch for fixes/small changes, minor for new components or
   features, major for breaking API changes (an FSD layer restructure, a breaking `exports` map
   change) — see `CLAUDE.md`'s Versioning hard rule for which.
3. Add a row to the **top** of this `README.md`'s "History & Release Notes" table, in the same
   commit as the code change and the version bump. `scripts/check-version-bump.ts` (part of CI)
   fails the build if a commit touches tracked framework files without both.
4. Run `pnpm verify` before committing — see `CLAUDE.md`'s Local iteration workflow hard rule.
5. Commit and push.

## In the consuming application (e.g. `one-web`)

Every version bump above needs a **follow-up commit in the application repo** — not the same
commit, since it lands in a different repository:

1. Update `framework/` to the new commit (`git submodule update --remote` or an equivalent `cd
framework && git pull` inside the submodule, then stage the updated gitlink from the app root).
2. Update the application's own `package.json` — the `"@vitip/web-framework"` dependency's
   `workspace:x.y.z` pin must exactly match this package's new version. `pnpm install` fails the
   moment the two drift, which is the intended trip-wire.
3. Bump the **application's own** `package.json` version and add its own History row, per the
   application's own versioning rule (a separate ritual from this package's — see the application's
   `CLAUDE.md`).
4. Run the application's own `pnpm check-framework-pin` (or equivalent) to confirm the submodule
   pointer and the workspace pin actually agree — this is the check that catches a partial update
   (the pin bumped but the submodule pointer left behind, or vice versa).
5. Run the application's own verify/test gate before committing.

## What can go wrong if a step is skipped

- **Pin bumped, submodule pointer not updated** (or the reverse): `pnpm check-framework-pin` fails
  in the application repo — the two numbers don't refer to the same actual code.
- **README row missing**: `scripts/check-version-bump.ts` fails this repo's own CI on the commit
  that changed tracked files without it.
- **Application-side commit forgotten entirely**: nothing fails immediately — the application keeps
  building against its last-pinned framework version, silently missing the change, until someone
  next touches the pin and has to reconstruct what changed across however many framework versions
  accumulated in between. This is the failure mode the two-commit ritual exists to prevent by
  making the follow-up commit small and immediate instead of batched later.
