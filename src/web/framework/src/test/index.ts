/**
 * Test utilities (`@vitip/web-framework/test-utils`) for applications' own component tests: the
 * same render helpers, store factory and MSW server the framework's tests use. Import the setup
 * side (jsdom shims + MSW lifecycle) separately from the application's vitest `setupFiles` via
 * `@vitip/web-framework/test-utils/setup`.
 */
export { createTestStore, renderWithProviders, renderWithDataRouter } from './renderWithProviders'
export { server } from './mocks/server'
export { handlers } from './mocks/handlers'
