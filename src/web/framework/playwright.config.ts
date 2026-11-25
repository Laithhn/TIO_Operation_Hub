import { createFrameworkPlaywrightConfig } from './playwright-shared.ts'

// End-to-end tests for the framework's STANDALONE host (index.html + dev/, see README.md):
// everything about the shell/chrome - menu behaviour, responsive drawer, floating nav, theme and
// language toggles, and the axe accessibility scans of the framework's own pages - lives here,
// so an application's e2e suite only has to cover its own journeys and a chrome redesign never
// touches an application's tests. Uses this package's own shared Playwright config
// (`createFrameworkPlaywrightConfig`) the same way a consuming application does.
export default createFrameworkPlaywrightConfig({
  // Port 4174, not 4173: an application's own preview may be running alongside.
  port: 4174,
  // Builds the host (vite.config.ts -> dist-host) and previews it. The host needs no backend:
  // static session, hardcoded menu, mock auth client baked into vite.config.ts.
  // `node <vite's own entry>`, NOT `pnpm exec vite`: when this repo is a submodule inside an
  // application, a `pnpm exec` started here re-installs a standalone node_modules over the
  // application-owned one (see CLAUDE.md). Spelled as a node invocation rather than the
  // node_modules/.bin shim so it runs under Windows' cmd as well as bash; the package resolves
  // in both layouts (vite is a devDependency of this package).
  command:
    'node node_modules/vite/bin/vite.js build && node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4174',
})
