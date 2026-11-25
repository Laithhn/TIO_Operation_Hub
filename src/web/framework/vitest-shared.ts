import type { TestUserConfig } from 'vitest/config'

type VitestCoverageConfig = NonNullable<TestUserConfig['coverage']>

/**
 * The boilerplate half of a Vitest `test` block every ViTIP package repeats verbatim - globals,
 * jsdom, CSS handling, the deliberately-behind-UTC timezone (a naive `new Date(dateOnlyString)`
 * that silently rolls a calendar date back a day under a UTC-ahead viewer fails a test with this
 * set, instead of surviving to production), the raised interaction-test timeout (Radix-portal +
 * react-day-picker interactions can exceed vitest's 5s default under CPU contention - confirmed as
 * genuine timeouts, not flakes, on a busy machine), and JUnit + coverage-reporter wiring for
 * Azure Pipelines / SonarQube. A consumer spreads this into its own `test` block and adds
 * `setupFiles`, `coverage.include`/`exclude`, and `coverage.thresholds` (its own baseline, never
 * this package's - see `frameworkVitestCoverageDefaults`).
 */
export const frameworkVitestDefaults: Pick<
  TestUserConfig,
  'globals' | 'css' | 'env' | 'testTimeout' | 'reporters' | 'outputFile'
> & { environment: 'jsdom' } = {
  globals: true,
  environment: 'jsdom',
  css: true,
  env: { TZ: 'America/New_York' },
  testTimeout: 15000,
  // JUnit output for Azure Pipelines' PublishTestResults task - readable failure details in the
  // Azure UI instead of scrolling raw `pnpm verify` logs. 'default' keeps the normal console
  // reporter too, so local `pnpm test` output is unaffected.
  reporters: ['default', 'junit'],
  outputFile: { junit: './test-results/junit.xml' },
}

/**
 * The boilerplate half of `test.coverage` - provider and reporter wiring, never the
 * package-specific `include`/`exclude`/`thresholds`. 'lcov' is what SonarQube reads
 * (`sonar.javascript.lcov.reportPaths`) - without it every file scans as 0% covered. 'cobertura'
 * is what Azure Pipelines' PublishCodeCoverageResults task consumes. `reportOnFailure: true`
 * overrides v8's default (false), which writes no coverage report at all if any test in the run
 * fails - that makes SonarQube's Zero Coverage Sensor read every file as 0% instead of just the
 * files whose tests actually failed.
 */
export const frameworkVitestCoverageDefaults: Pick<
  VitestCoverageConfig,
  'provider' | 'reporter' | 'reportOnFailure'
> = {
  provider: 'v8',
  reporter: ['text', 'html', 'lcov', 'cobertura'],
  reportOnFailure: true,
}
