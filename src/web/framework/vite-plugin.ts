import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { Plugin } from 'vite'

/**
 * Files the framework owns but that must be served from an APPLICATION's origin root, outside
 * the bundle: `theme-init.js` (stamps `data-theme` before first paint - a blocking classic script,
 * see the Theming rule) and `silent-callback.{html,js}` (the OIDC silent-SSO iframe target - see
 * the Auth section). Until framework-split V1.5.0 every application kept byte-for-byte copies in
 * its `public/` folder, guarded by a parity test; this plugin removes the copies: it serves the
 * canonical files from this package during `vite dev` and emits them into the build output, so a
 * change here reaches every application through the normal version bump alone.
 */
const PUBLIC_FILES: ReadonlyArray<{ name: string; contentType: string }> = [
  { name: 'theme-init.js', contentType: 'text/javascript; charset=utf-8' },
  { name: 'silent-callback.html', contentType: 'text/html; charset=utf-8' },
  { name: 'silent-callback.js', contentType: 'text/javascript; charset=utf-8' },
]

const publicDir = path.resolve(import.meta.dirname, 'public')

function read(name: string): Buffer {
  return readFileSync(path.join(publicDir, name))
}

/**
 * Add to an application's `vite.config.ts` plugins: `frameworkPublicFiles()`. The application
 * must NOT also ship its own copies in `public/` - Vite would then serve/copy those instead.
 */
export function frameworkPublicFiles(): Plugin {
  return {
    name: 'vitip-web-framework:public-files',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = PUBLIC_FILES.find(({ name }) => req.url === `/${name}`)
        if (!file) {
          next()
          return
        }
        res.setHeader('Content-Type', file.contentType)
        res.end(read(file.name))
      })
    },
    generateBundle() {
      for (const { name } of PUBLIC_FILES) {
        this.emitFile({ type: 'asset', fileName: name, source: read(name) })
      }
    },
  }
}

/**
 * `rollupOptions.output.manualChunks` for an application's `vite.config.ts` build - every rule
 * here pins a dependency this package itself brings in, so an application never has to
 * rediscover these chunking bugs on its own:
 *
 * Leaflet/react-leaflet are re-exported from `shared/ui`'s barrel (`Map.tsx`) for a normal,
 * always-available import experience, but they're only used by map-bearing pages - left to
 * Vite's default automatic chunking, adding them was enough to flip the heuristic and merge the
 * *entire* pre-existing `shared/ui` vendor chunk (~850 kB) into the main eager entry chunk instead
 * of keeping it split out (discovered via `pnpm check-bundle-size` failing after this component
 * was added - see the Maps & real-time data section). Pinning this one dependency to its own
 * chunk explicitly keeps that split deterministic regardless of future `shared/ui` additions.
 * MapLibre/react-map-gl don't need the same treatment - they're already isolated via
 * `Map3D.tsx`'s `React.lazy()` dynamic import, which Vite always splits into its own chunk.
 *
 * `esri-leaflet`/`react-esri-leaflet` are deliberately NOT pinned here: only the ui-components
 * page (a lazy route) imports them, so default chunking already keeps them out of every other
 * map-bearing page's download. Pinning them to their own named chunk was tried first and made
 * things worse - Rolldown moved leaflet core itself INTO that chunk (the function returned
 * `'leaflet'` for it, but the emitted `'esri-leaflet'` chunk still absorbed it), so a Leaflet page
 * would have downloaded all of esri-leaflet transitively. Revisit only if a second page starts
 * importing esri-leaflet AND build output shows it duplicated/eagerly merged.
 *
 * Once any `manualChunks` function exists, Rollup stops applying its own automatic
 * vendor-splitting to everything else too - so `@radix-ui` and `sonner` (both legitimately eager:
 * `AppProviders` mounts `<Toaster/>` and `AppHeader`/`SideMenu` use Radix-based `shared/ui`
 * components unconditionally) land back in the main entry chunk without these two rules,
 * threatening the entry chunk's bundle-size budget. Splitting them out explicitly doesn't reduce
 * the total eager download weight (they're still downloaded on every page either way) but keeps
 * the per-chunk gate meaningful and gives this vendor code its own long-term-cacheable chunk.
 */
export function frameworkManualChunks(id: string): string | undefined {
  if (id.includes('node_modules/leaflet') || id.includes('node_modules/react-leaflet')) {
    return 'leaflet'
  }
  if (id.includes('node_modules/echarts') || id.includes('node_modules/zrender')) {
    return 'charts-vendor'
  }
  if (id.includes('node_modules/@tanstack')) {
    return 'tanstack-vendor'
  }
  if (id.includes('node_modules/@radix-ui')) {
    return 'radix-vendor'
  }
  if (id.includes('node_modules/sonner')) {
    return 'sonner-vendor'
  }
  return undefined
}
