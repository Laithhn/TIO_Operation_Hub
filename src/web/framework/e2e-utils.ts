import { expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// Playwright helpers shared between this package's own e2e suite and a consuming application's.
// Deliberately imports nothing beyond @playwright/test and @axe-core/playwright - never
// `./test-utils` (src/test/index.ts), which pulls in MSW/node, RTL and the store factory and
// would drag the jsdom/vitest world into Playwright's Node runtime.

/**
 * Gates on 'critical'/'serious' impact violations only - 'moderate'/'minor' findings still get
 * logged (visible in the CI step output) but don't fail the build, to avoid a noisy false start
 * from third-party (Radix UI) markup neither this package nor an application fully controls.
 * Tighten once the baseline is clean.
 */
export async function expectNoSeriousViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze()
  const serious = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  )

  if (serious.length > 0) {
    console.log(JSON.stringify(serious, null, 2))
  }
  expect(
    serious,
    `${serious.length} critical/serious a11y violation(s) - see console output above`,
  ).toHaveLength(0)
}

export interface MockMeMenuNode {
  id: string
  labelKey: string
  route?: string
  requiredPermission?: string
  children?: MockMeMenuNode[]
}

export interface MockMeResponseOverrides {
  subject?: string
  preferredUsername?: string
  name?: string
  email?: string
  roles?: string[]
  rights?: string[]
  menu?: MockMeMenuNode[]
}

export interface MockMeResponse {
  subject: string
  preferredUsername: string
  name: string
  email: string
  roles: string[]
  rights: string[]
  menu: MockMeMenuNode[]
}

const DEFAULT_ME_RESPONSE: MockMeResponse = {
  subject: '1',
  preferredUsername: 'jdoe',
  name: 'Jane Doe',
  email: 'jane@example.com',
  roles: ['Demo.User'],
  rights: [],
  menu: [],
}

/**
 * Intercepts `GET /me` (the one real request AUTH_MODE=mock's fake in-memory session makes) with
 * a fulfilled JSON response - an application supplies its own `menu`/`rights` shaped to the
 * routes it actually tests; everything else falls back to a generic signed-in user. Returns the
 * response actually installed, so a test can assert against it without repeating the shape.
 */
export async function mockMeRoute(
  page: Page,
  overrides: MockMeResponseOverrides = {},
): Promise<MockMeResponse> {
  const response: MockMeResponse = { ...DEFAULT_ME_RESPONSE, ...overrides }
  await page.route('**/me', (route) => route.fulfill({ json: response }))
  return response
}
