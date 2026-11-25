import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { readFileSync } from 'node:fs'

// The framework's STANDALONE host (`pnpm --filter @vitip/web-framework dev` / `build:host` /
// `preview`): index.html + dev/main.tsx, serving the framework's own pages behind its shell with
// a hardcoded menu and no API (see dev/session.ts and README.md). Tests use vitest.config.ts,
// not this file. Applications never use this config - they have their own vite.config.ts.
const pkg = JSON.parse(
  readFileSync(path.resolve(import.meta.dirname, './package.json'), 'utf-8'),
) as { version: string }

export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: {
    // Host contract: __APP_VERSION__ is normally the application's version; standalone, it's ours.
    __APP_VERSION__: JSON.stringify(pkg.version),
    // The host never talks to an identity provider or an API: force the in-memory mock auth
    // client and the host's own product name. Baked in here rather than in a `.env` file - the
    // consuming repo's root .gitignore ignores `.env` at any depth, so such a file would silently
    // never be committed (found the hard way in V1.3.2) and a fresh clone would boot the host
    // in Keycloak mode. Tests use .env.test (vitest.config.ts), not this file.
    'import.meta.env.VITE_AUTH_MODE': JSON.stringify('mock'),
    'import.meta.env.VITE_APP_NAME': JSON.stringify('ViTIP Web Framework'),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    // Not 5173 - an application built on the framework usually runs there at the same time.
    port: 5174,
    fs: {
      // Nested-as-a-submodule case: installed packages live in the application's
      // node_modules/.pnpm one level up, outside what Vite allows by default once this repo's
      // own pnpm-workspace.yaml marks this directory as the workspace root - see vitest.config.ts.
      allow: [import.meta.dirname, path.resolve(import.meta.dirname, '../node_modules')],
    },
  },
  build: {
    outDir: 'dist-host',
  },
})
