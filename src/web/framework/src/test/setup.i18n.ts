import { beforeAll } from 'vitest'
import { initI18n } from '@/shared/i18n'

// The framework's own i18n test setup (listed after setup.ts in vitest.config.ts's setupFiles).
// Menu-driven components (Breadcrumbs, MenuItem, FloatingNavMenu, placeholder) translate
// `nav.*` label keys that come from runtime API data and are OWNED BY THE APPLICATION (its own
// i18n namespace) - the framework must never import an application's locale files, so its tests
// register a fixture namespace through the same `initI18n({ loaders })` API an application uses.
// Awaited here (main.tsx never awaits it) because a synchronous test render right after module
// import would otherwise race the lazy locale load - see the comment in one-web's
// src/test/setup.ts for the CI failure that motivated this.
beforeAll(async () => {
  await initI18n({
    loaders: {
      app: (language) => import(`./locales/${language}/app.json`),
    },
  })
})
