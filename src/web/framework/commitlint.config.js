export default {
  extends: ['@commitlint/config-conventional'],
  // This repo's actual, established commit convention (see `git log`) is a plain imperative
  // summary with an optional version-range suffix - e.g. "Add header breadcrumbs, animated
  // sidebar collapse, and full-screen focus mode (V1.14.0-V1.15.0)" - not `type(scope): subject`.
  // @commitlint/config-conventional's type/subject rules require that colon-separated shape, so
  // every single commit in this repo's history (and the first commit made after adding this
  // config) would fail them. Disabled to match reality rather than force a style change - keep
  // the rest of the conventional preset (header length, no trailing period, etc.) as real hygiene
  // checks.
  rules: {
    'type-empty': [0],
    'type-enum': [0],
    'subject-empty': [0],
  },
}
