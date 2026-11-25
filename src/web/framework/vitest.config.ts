import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { readFileSync } from 'node:fs'
import { frameworkVitestDefaults, frameworkVitestCoverageDefaults } from './vitest-shared.ts'

// The framework's own test runner - kept separate from the application's vite.config.ts so the
// package stays testable standalone (it is extracted to its own repository later - see
// docs/FRAMEWORK_SPLIT_PLAN.md in one-web). Mirrors the application's vitest settings.
const pkg = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, './package.json'), 'utf-8'),
) as {
  version: string
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Host contract (see README): the application injects its own version; the framework's tests
  // render AppFooter with the framework's, which is as good a stand-in as any.
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    fs: {
      // When this repo is a submodule inside an application, the installed packages live in the
      // APPLICATION's node_modules/.pnpm store - one level above this directory. Vite's default
      // allow-list stops at the nearest pnpm-workspace.yaml (this repo's own), so `?raw` /
      // `?worker&url` imports of store files ("Denied ID ...") fail unless the parent's
      // node_modules is allowed explicitly. Standalone, that path doesn't exist and is inert.
      allow: [import.meta.dirname, path.resolve(import.meta.dirname, '../node_modules')],
    },
  },
  test: {
    ...frameworkVitestDefaults,
    // Shared shims + MSW lifecycle first, then the framework's own i18n fixture namespaces - see
    // src/test/setup.ts for why those are two files.
    setupFiles: ['./src/test/setup.ts', './src/test/setup.i18n.ts'],
    coverage: {
      ...frameworkVitestCoverageDefaults,
      include: ['src/**/*.{ts,tsx}'],
      // src/shared/i18n/i18n.ts: a bootstrap chain whose only uncovered line is a
      // .catch(reportError) for an i18next init() rejection that isn't realistically triggerable
      // without mocking the whole i18next factory chain (same exclusion the app had for it).
      exclude: ['src/test/**', '**/*.config.*', 'src/shared/i18n/i18n.ts'],
      // Floors, not targets - set just under the baseline measured when the code moved here
      // (framework-split P2, 2026-08-27: statements 97.23%, branches 93.22%, functions 95.85%,
      // lines 97.77% - functions dipped below the app's old 96% floor because the app's own
      // well-covered dashboard/live-events code left this tree). Raise as coverage improves;
      // never lower to make a failing run pass.
      thresholds: {
        statements: 97,
        branches: 93,
        functions: 95.5,
        lines: 97.5,
      },
    },
    // e2e/**: Playwright specs (playwright.config.ts), not vitest's - the default include would
    // otherwise pick up *.spec.ts there.
    exclude: ['**/node_modules/**', 'e2e/**'],
  },
})
