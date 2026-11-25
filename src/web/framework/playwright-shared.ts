import { defineConfig, devices, type PlaywrightTestConfig } from '@playwright/test'

export interface FrameworkPlaywrightOptions {
  /** Port the built app is previewed on - each package needs its own so they can run at once. */
  port: number
  /**
   * Shell command that builds and serves the app on `port`. An application uses its own Vite
   * (`pnpm exec vite build --mode test && pnpm exec vite preview --host 127.0.0.1`); this
   * package's own suite runs Vite via `node node_modules/vite/bin/vite.js` instead - a
   * `pnpm exec` here would re-install a standalone `node_modules` when this repo is checked out
   * as an application's submodule (see CLAUDE.md's nested-checkout rule).
   */
  command: string
  /** Defaults to './e2e'. */
  testDir?: string
}

/**
 * The Playwright config every ViTIP package repeats verbatim except its port and webServer
 * command. IPv4 loopback, not 'localhost': `vite preview` only binds one address family, and
 * Firefox resolves 'localhost' to ::1 first - a mismatch that surfaces as a random
 * NS_ERROR_CONNECTION_REFUSED that reads as app flakiness rather than a config bug.
 */
export function createFrameworkPlaywrightConfig({
  port,
  command,
  testDir = './e2e',
}: FrameworkPlaywrightOptions): PlaywrightTestConfig {
  const baseURL = `http://127.0.0.1:${port}`
  return defineConfig({
    testDir,
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: process.env.CI ? 2 : 0,
    reporter: 'html',
    use: {
      baseURL,
      trace: 'on-first-retry',
    },
    projects: [
      { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
      { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    ],
    webServer: {
      command,
      url: baseURL,
      reuseExistingServer: !process.env.CI,
    },
  })
}
