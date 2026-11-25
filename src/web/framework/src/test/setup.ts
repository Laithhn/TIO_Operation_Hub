import '@testing-library/jest-dom/vitest'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { cleanup } from '@testing-library/react'
import { server } from './mocks/server'

// Shared vitest setup for the framework AND for applications built on it (exported as
// `@vitip/web-framework/test-utils/setup`): jsdom shims and the MSW server lifecycle. It
// deliberately does NOT initialize i18n - that's the one thing that differs per package (which
// namespaces exist), so each package's own setup file does it: the framework's
// `setup.i18n.ts` registers a test fixture namespace, an application registers its real
// `appNamespaceLoaders`. Both must be listed after this file in `setupFiles`.

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
})
afterEach(() => {
  server.resetHandlers()
  cleanup()
})
afterAll(() => server.close())

// jsdom doesn't implement matchMedia - features/theme-toggle reads it for the initial theme.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// jsdom leaves localStorage/sessionStorage unavailable unless a backing file is passed to the
// runner, which the project does not do. Provide a simple in-memory Storage so the app's persisted
// UI preferences are exercised in tests without depending on a browser-specific runtime.
const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
}

const memoryStorage = createMemoryStorage()
Object.defineProperty(window, 'localStorage', {
  configurable: true,
  value: memoryStorage,
})
Object.defineProperty(window, 'sessionStorage', {
  configurable: true,
  value: createMemoryStorage(),
})
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: memoryStorage,
})
Object.defineProperty(globalThis, 'sessionStorage', {
  configurable: true,
  value: createMemoryStorage(),
})

// Radix popper/scroll-area primitives expect ResizeObserver to exist.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub)

// jsdom doesn't implement these - Radix Select's open/close pointer-capture logic and its
// scroll-into-view-on-open behavior both call them unconditionally.
if (!Element.prototype.hasPointerCapture) {
  Element.prototype.hasPointerCapture = () => false
}
if (!Element.prototype.setPointerCapture) {
  Element.prototype.setPointerCapture = () => {}
}
if (!Element.prototype.releasePointerCapture) {
  Element.prototype.releasePointerCapture = () => {}
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}
// Combobox/TreeSelect reset their list scroll position on search input.
if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = () => {}
}
