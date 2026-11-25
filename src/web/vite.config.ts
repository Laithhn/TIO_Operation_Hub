import path from 'node:path';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, mergeConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { frameworkManualChunks, frameworkPublicFiles } from '@vitip/web-framework/vite';
import { vtConfig, vtFramework } from './vt-framework.ts';

const dirname = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(path.resolve(dirname, 'package.json'), 'utf8')) as { version: string };

// The production build goes into the API's wwwroot so one deployment serves both.
// The SPA is built on the VITIP.ONE framework (framework/, see framework-VENDOR.md), consumed from source.
// vtFramework/vtConfig still integrate the legacy VtWebGuiFramework (vendor/) for pages not migrated yet (removed at M8).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const webPort = Number(env.TIOHUB_WEB_PORT || 5173);
  const apiUrl = env.TIOHUB_API_URL || 'http://localhost:5094';
  return mergeConfig(vtConfig(), {
    plugins: [vtFramework(), react({ include: /\.(jsx|tsx|js)$/ }), tailwindcss(), frameworkPublicFiles()],
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      // Decision D-M1: the hub keeps its own cookie sign-in (Forms/Windows), so the framework never talks to Keycloak. Its
      // session comes from GET /api/v1/me through AppProviders' staticSession; 'mock' makes the framework's own auth client
      // inert (its logout only clears local state, which the hub then turns into its own sign-out).
      'import.meta.env.VITE_AUTH_MODE': JSON.stringify('mock'),
      'import.meta.env.VITE_AUTH_SILENT_SSO': JSON.stringify('false'),
      'import.meta.env.VITE_APP_NAME': JSON.stringify('TIO Operations Hub')
    },
    resolve: {
      alias: {
        // '@app' is the hub's own source; '@' is the framework's internal alias, needed because framework/src compiles here.
        // Hub code reaches the framework only through '@vitip/web-framework/*' subpaths.
        '@app': path.resolve(dirname, 'src'),
        '@': path.resolve(dirname, 'framework/src')
      }
    },
    // cssMinify 'esbuild': Vite 8's default (lightningcss) rejects invalid selectors in the legacy VtWebGuiFramework CSS
    // (`::placeholder:not(...)`). Temporary until that CSS is removed (VITIP.ONE migration M8).
    build: {
      outDir: '../TioHub.Api/wwwroot', emptyOutDir: true, sourcemap: false, assetsInlineLimit: 0, chunkSizeWarningLimit: 902, cssMinify: 'esbuild',
      rolldownOptions: {
        // Chunk groups, in priority order: React first, then the framework's own rules (frameworkManualChunks). Rolldown pulls a group's
        // dependencies into it, so with the framework's rules alone React ended up in the 'leaflet' chunk (react-leaflet depends on it)
        // and every page downloaded Leaflet with React.
        output: {
          codeSplitting: {
            groups: [
              { name: 'react-vendor', test: /[\/]node_modules[\/](react|react-dom|scheduler)[\/]/, priority: 20 },
              { name: (id: string) => frameworkManualChunks(id) ?? null, priority: 10 }
            ]
          }
        },
        // The framework's ui barrel re-exports its Leaflet map (shared/ui/Map.tsx), which it keeps side-effect free so that it tree-shakes
        // out where no map is drawn; the leaflet packages themselves declare no "sideEffects", so without this every page would download
        // Leaflet (166 kB). Leaflet still loads where a map uses it (the Client Map's fallback without WebGL2).
        treeshake: { moduleSideEffects: (id: string) => !/[\/]node_modules[\/](leaflet|react-leaflet|@react-leaflet[\/]core)[\/][^?]*\.js$/.test(id) }
      }
    },
    server: { port: webPort, strictPort: Boolean(env.TIOHUB_WEB_PORT), proxy: { '/api': apiUrl, '/env.js': apiUrl } },
    test: { environment: 'node', include: ['src/**/*.test.ts', 'src/**/*.test.tsx'] }
  }) as never;
});
