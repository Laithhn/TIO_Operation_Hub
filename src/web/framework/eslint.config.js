import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import i18next from 'eslint-plugin-i18next'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import importX from 'eslint-plugin-import-x'
import tseslint from 'typescript-eslint'

const STORAGE_MESSAGE = (storage) =>
  `Do not persist state directly in ${storage} - see CLAUDE.md Auth section. Non-auth persistence needs an explicit eslint override.`

/**
 * The one ESLint configuration for the framework and every application built on it. The
 * framework's own `eslint.config.js` is the default export below; an application's config is a
 * one-liner calling this factory (see one-web's root `eslint.config.js`) - shared through the
 * package's `./eslint` export rather than copy-pasted per repository, which is exactly the drift
 * the legacy VtWebGuiFramework setup suffered from.
 *
 * @param {object} options
 * @param {string} options.tsconfigRootDir - the calling package's root (`import.meta.dirname`),
 *   so typescript-eslint's projectService resolves that package's tsconfig.
 * @param {string[]} [options.ignores] - extra top-level ignore patterns (an application passes
 *   `['framework/**']`, since the framework directory is linted by its own config).
 * @param {string[]} [options.brandWords] - extra regexes for literal JSX text that is a fixed,
 *   deliberately-untranslated brand constant rather than UI copy (see i18next/no-literal-string).
 * @param {boolean} [options.restrictFrameworkAlias] - applications pass `true`: bans the `@/`
 *   alias in their `src/**` (it is the framework's internal alias), so framework code is only
 *   reached through the package's subpaths (`@vitip/web-framework/ui`, ...).
 * @param {boolean} [options.applicationStyleDiscipline] - applications pass `true`: bans raw
 *   Tailwind type-size utilities (`text-xs`/`text-sm`/`text-base`/.../`text-[..]`) and
 *   radius-scale utilities (`rounded`, `rounded-sm/md/lg/...`, `rounded-[..]`) in class strings
 *   under their `src/**` (tests excluded). Type roles come from `<Typography variant>`, surfaces
 *   from framework components (Card, Badge, IconButton, FloatingPanel, ...) - so a redesign that
 *   changes what "body copy" or "a card corner" is reaches every application with no code
 *   change. `rounded-full` and `rounded-none` (circles/pills and squares) are geometry, not the
 *   radius scale, and stay allowed.
 * @param {string[]} [options.styleDisciplineIgnores] - paths the style-discipline selectors skip,
 *   for an application carrying known pre-existing violations (or a page that deliberately draws
 *   a fixed-size mock of the UI rather than the UI itself). Every other rule, the lucide
 *   namespace ban included, still applies to them - this narrows one rule, it does not exempt a
 *   file. Keep the list shrinking: each entry is debt, and the application's own config should
 *   say why it is there.
 */
export function createFrameworkEslintConfig({
  tsconfigRootDir,
  ignores = [],
  brandWords = [],
  restrictFrameworkAlias = false,
  applicationStyleDiscipline = false,
  styleDisciplineIgnores = [],
}) {
  const applicationOnly = restrictFrameworkAlias
    ? [
        {
          files: ['src/**/*.{ts,tsx}'],
          rules: {
            'no-restricted-imports': [
              'error',
              {
                patterns: [
                  {
                    group: ['@/*'],
                    message:
                      "Import the framework through its package subpaths (e.g. '@vitip/web-framework/ui') - '@/' is the framework's internal alias. This app's own code is '@app/*'.",
                  },
                ],
              },
            ],
          },
        },
      ]
    : []

  // Left boundary: start, whitespace, or a variant prefix like `md:`/`hover:`. Type sizes: every
  // Tailwind text-size utility incl. arbitrary values. Radii: bare `rounded`, side-scoped
  // (`rounded-t`, `rounded-se`, ...), and every scale step or arbitrary value - but NOT
  // `rounded-full`/`rounded-none`, which never match because after `rounded` they need a
  // boundary or a scale step.
  const STYLE_DISCIPLINE_PATTERN =
    /(^|\s|:)(text-(xs|sm|base|lg|xl|[2-9]xl|\[[^\]]+\])|rounded(-(t|r|b|l|s|e|tl|tr|br|bl|ss|se|es|ee))?(-(xs|sm|md|lg|xl|[2-9]xl|\[[^\]]+\]))?)(\s|$)/
  const styleDisciplineMessage =
    'Type sizes (text-xs/sm/base/lg/...) and corner radii (rounded, rounded-sm/md/lg/...) are the framework\'s design decisions - in application code use <Typography variant="..."> for text and framework components (Card, Badge, IconButton, FloatingPanel, ...) for surfaces, so a redesign reaches every app without code changes. rounded-full / rounded-none (circles, pills, squares) are geometry and stay allowed. See CLAUDE.md\'s Theming rule.'
  // Class strings show up as JSX className literals/templates, `cn(...)` arguments, and object
  // properties named *Class/*ClassName (e.g. a swatchClass map).
  const styleDisciplineSelectors = [
    `JSXAttribute[name.name="className"] Literal[value=${STYLE_DISCIPLINE_PATTERN}]`,
    `JSXAttribute[name.name="className"] TemplateElement[value.raw=${STYLE_DISCIPLINE_PATTERN}]`,
    `CallExpression[callee.name="cn"] Literal[value=${STYLE_DISCIPLINE_PATTERN}]`,
    `CallExpression[callee.name="cn"] TemplateElement[value.raw=${STYLE_DISCIPLINE_PATTERN}]`,
    `Property[key.name=/[cC]lass(Name)?$/] Literal[value=${STYLE_DISCIPLINE_PATTERN}]`,
  ].map((selector) => ({ selector, message: styleDisciplineMessage }))

  const lucideNamespaceBan = {
    selector: "ImportDeclaration[source.value='lucide-react'] ImportNamespaceSpecifier",
    message:
      "Don't `import * as Icons from 'lucide-react'` - it bundles the entire icon set. Use named imports (import { Bell } from 'lucide-react') or DynamicIcon from 'lucide-react/dynamic' for menu-driven icons.",
  }

  // ESLint replaces (never merges) a rule's options between config blocks, so the application
  // block restates the lucide ban alongside the style selectors instead of losing it.
  const applicationStyleOnly = applicationStyleDiscipline
    ? [
        {
          files: ['src/**/*.{ts,tsx}'],
          ignores: ['**/*.test.{ts,tsx}', ...styleDisciplineIgnores],
          rules: {
            'no-restricted-syntax': ['error', lucideNamespaceBan, ...styleDisciplineSelectors],
          },
        },
      ]
    : []

  return tseslint.config(
    {
      // storybook/ is a separate pnpm workspace project (its own eslint.config.js, calling this
      // same factory) - not covered by this call's tsconfigRootDir/projectService, so it must be
      // excluded here rather than picked up and failed by the project service.
      ignores: ['dist', 'coverage', 'playwright-report', 'test-results', 'storybook', ...ignores],
    },
    {
      // Applies everywhere (including shared/ui) - accessibility is a base component-library
      // concern, not just a pages/features one, unlike the i18n literal-string rule below.
      extends: [
        js.configs.recommended,
        ...tseslint.configs.recommendedTypeChecked,
        jsxA11y.flatConfigs.recommended,
      ],
      files: ['**/*.{ts,tsx}'],
      languageOptions: {
        ecmaVersion: 2022,
        globals: globals.browser,
        parserOptions: {
          // Type-aware rules (no-floating-promises, no-misused-promises, ...) need a real
          // program per file. projectService auto-discovers the right tsconfig (app vs. node)
          // by walking up from each linted file - see tsconfig.json's project references.
          projectService: true,
          tsconfigRootDir,
        },
      },
      plugins: {
        'react-hooks': reactHooks,
        'react-refresh': reactRefresh,
        i18next,
        'import-x': importX,
      },
      rules: {
        ...reactHooks.configs.recommended.rules,
        'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
        '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_' }],
        // Steiger enforces FSD *layer direction* but not cycles *within* a layer - two modules
        // in the same slice importing each other is invisible to it. Scoped to src via the
        // resolver below; node_modules resolution is skipped for performance.
        'import-x/no-cycle': ['error', { ignoreExternal: true }],
        'import-x/no-self-import': 'error',
        // OWASP hard rule (see CLAUDE.md Auth section): access tokens must stay in-memory only
        // (shared/api/tokenStorage.ts), never in localStorage/sessionStorage. Theme persistence is
        // the one deliberate non-auth exception - see the theme-toggle override below.
        'no-restricted-globals': [
          'error',
          { name: 'localStorage', message: STORAGE_MESSAGE('localStorage') },
          { name: 'sessionStorage', message: STORAGE_MESSAGE('sessionStorage') },
        ],
        'no-restricted-properties': [
          'error',
          { object: 'window', property: 'localStorage', message: STORAGE_MESSAGE('localStorage') },
          {
            object: 'window',
            property: 'sessionStorage',
            message: STORAGE_MESSAGE('sessionStorage'),
          },
        ],
        // Bundle-size rule (see CLAUDE.md): dynamic menu icons must resolve via
        // lucide-react/dynamic's <DynamicIcon>, never a namespace import of the whole icon set.
        'no-restricted-syntax': ['error', lucideNamespaceBan],
      },
    },
    {
      // Config files (eslint.config.js, commitlint.config.js, ...) aren't part of the app/node
      // tsconfig projects (no allowJs), so the type-aware program can't cover them - drop back to
      // syntactic-only linting for plain JS rather than erroring "not found by the project service".
      files: ['**/*.js'],
      extends: [tseslint.configs.disableTypeChecked],
    },
    {
      // shared/ui primitives follow the standard shadcn/Radix pattern of co-exporting a cva
      // `variants` function or Radix sub-components (DialogOverlay, SheetClose, ...) alongside
      // the main component from the same file - by design, not an oversight. Fast Refresh only
      // matters while a file is being actively hot-edited; a stable component-library layer
      // doesn't get that same churn the way pages/features do, so the tradeoff this rule guards
      // doesn't apply here the same way. Same category of layer-scoped exception as
      // i18next/no-literal-string being off for shared/ui below.
      files: ['src/shared/ui/**/*.tsx'],
      rules: {
        'react-refresh/only-export-components': 'off',
      },
    },
    {
      // Enforces the reportError seam (see CLAUDE.md's Error reporting section): every error path
      // in the app must funnel through reportError() instead of an ad hoc console call, so a real
      // provider can be wired in later from one place. Scoped to src (not scripts/e2e, which are
      // build/test tooling that legitimately logs to stdout) and reportError.ts itself is exempted
      // since it's the one place the console call is supposed to live.
      files: ['src/**/*.{ts,tsx}'],
      ignores: ['**/*.test.{ts,tsx}', 'src/shared/lib/errorReporting/reportError.ts'],
      rules: {
        'no-console': 'error',
      },
    },
    {
      // The shared persisted-storage helper (shared/lib/storage/persistedStorage.ts) is the one
      // place localStorage is touched directly for UI-preference persistence - theme-toggle,
      // nav-menu-style, nav-dock and the nav domain pick all go through it instead of each carrying their own
      // eslint exception (see CLAUDE.md's Theming section / the V1.16.5 settings-persistence entry).
      // Never a credential - the OWASP no-token-persistence rule in CLAUDE.md's Auth section
      // still applies to shared/api/tokenStorage.ts.
      files: [
        'src/shared/lib/storage/**/*.ts',
        // Scroll-position restoration is the same category of deliberate, non-auth storage use -
        // sessionStorage instead of localStorage, but the OWASP token rule cares about which data
        // goes in, not which of the two Web Storage APIs carries it.
        'src/shared/lib/hooks/useScrollRestoration.ts',
        'src/shared/lib/hooks/useScrollRestoration.test.tsx',
        // Tests seed/clear localStorage directly to simulate what a real browser already has
        // stored, for the features that persist through it (theme, nav-menu-style, nav-dock, the
        // selected nav domain, the section rail's hidden state, the published brand).
        'src/features/theme-toggle/**/*.test.ts',
        'src/features/nav-menu-style/**/*.test.ts',
        'src/features/nav-dock/**/*.test.ts',
        'src/features/visible-menu/model/*.test.ts',
        'src/widgets/SectionRail/**/*.test.tsx',
        'src/entities/branding/**/*.test.ts',
        'src/entities/branding/**/*.test.tsx',
      ],
      rules: {
        'no-restricted-globals': 'off',
        'no-restricted-properties': 'off',
      },
    },
    {
      // The OIDC client's PKCE state store (code_verifier + state) must survive the full-page
      // navigation to Keycloak and back, so it can't be in-memory - see authClient.ts. It holds a
      // single-use verifier, never a token: the token store stays in-memory (InMemoryWebStorage),
      // so the OWASP no-token-persistence rule (CLAUDE.md Auth section) is unaffected.
      files: ['src/shared/api/authClient.ts'],
      rules: {
        'no-restricted-globals': 'off',
        'no-restricted-properties': 'off',
      },
    },
    {
      // Every user-facing string in page/feature/widget JSX must go through t('key', 'Default')
      // - see CLAUDE.md i18n hard rule. Scoped away from shared/ui and entities, which legitimately
      // contain non-user-facing literals (Tailwind classes, cva variants, data-slot attrs) that would
      // otherwise be noisy false positives for a rule aimed at "don't hardcode copy in a page".
      files: [
        'src/pages/**/*.tsx',
        'src/widgets/**/*.tsx',
        'src/features/**/*.tsx',
        'src/app/**/*.tsx',
      ],
      ignores: ['**/*.test.tsx'],
      plugins: { i18next },
      rules: {
        'i18next/no-literal-string': [
          'error',
          {
            // default 'jsx-text-only' mode: only flags literal text rendered directly inside JSX
            // (e.g. <p>Some text</p>), not attribute values or non-JSX strings - see plugin docs.
            words: {
              exclude: [
                '[0-9!-/:-@[-`{-~]+', // punctuation/numeric only
                '[A-Z_-]+', // ALL_CAPS constants
                // Fixed, deliberately-untranslated brand wordmark (see docs/PROJECT_PLAN.md)
                '^ViTIP( One( Platform)?)?$',
                // Fixed product name + legal entity name in AppFooter - same "brand constant,
                // not UI copy" exception as the wordmark above (see CLAUDE.md's Footer rule)
                '^ViTIP\\.One$',
                '^Vitronic Machine Vision LLC$',
                // email addresses (e.g. the dev-mode sample login hint) - literal data, not UI copy
                '^\\S+@\\S+\\.\\S+$',
                ...brandWords,
              ],
            },
          },
        ],
      },
    },
    // The application-only blocks come LAST on purpose. ESLint replaces (never merges) a rule's
    // options between config blocks, so the `no-restricted-syntax: [lucideNamespaceBan]` above -
    // which matches `**/*.{ts,tsx}`, i.e. application files too - wipes out any earlier block's
    // selectors. While these two sat first in the array, `applicationStyleDiscipline` silently
    // enforced nothing in a consuming app (raw `text-xs`/`text-sm` passed `pnpm lint`).
    ...applicationOnly,
    ...applicationStyleOnly,
  )
}

// The framework's own lint run (`pnpm --filter @vitip/web-framework lint`).
export default createFrameworkEslintConfig({ tsconfigRootDir: import.meta.dirname })
