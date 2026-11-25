/**
 * The ONLY module in the app allowed to read configuration. Everything else
 * (API base URL, timeouts, feature flags) must go through `env` from here.
 *
 * Resolution order: `window.__ENV__` (injected at container start by
 * docker-entrypoint.sh, see /env.js) takes priority over Vite build-time
 * `import.meta.env.VITE_*` values, so a single built Docker image can be
 * promoted across dev/stage/prod without a rebuild.
 */
import { mapTileTemplate } from './mapSource'
import { ROUTES } from './routes'

interface RuntimeEnv {
  API_BASE_URL?: string
  API_TIMEOUT_MS?: string
  APP_NAME?: string
  MAP_BASE_LAYER?: string
  MAP_TILE_URL?: string
  MAP_GLYPHS_URL?: string
  MAP_ATTRIBUTION?: string
  MAP_ESRI_DYNAMIC_URL?: string
  MAPBOX_ACCESS_TOKEN?: string
  AUTH_MODE?: string
  AUTH_SILENT_SSO?: string
  KEYCLOAK_AUTHORITY?: string
  KEYCLOAK_CLIENT_ID?: string
  KEYCLOAK_REDIRECT_URI?: string
  KEYCLOAK_POST_LOGOUT_REDIRECT_URI?: string
}

declare global {
  interface Window {
    __ENV__?: RuntimeEnv
  }
}

function readValue(key: keyof RuntimeEnv, viteKey: string, fallback: string): string {
  const runtimeValue = typeof window !== 'undefined' ? window.__ENV__?.[key] : undefined
  if (runtimeValue) return runtimeValue

  const buildTimeValue = import.meta.env[viteKey] as string | undefined
  if (buildTimeValue) return buildTimeValue

  return fallback
}

/**
 * The single knob every map-bearing page's `widgets/BaseMap` reads to decide what to render - see
 * the Maps & real-time data section in CLAUDE.md. It picks the base, not the engine: BaseMap draws
 * with MapLibre where the machine has a GPU and with Leaflet everywhere else, whatever this says.
 * 'osm' -> `mapTileUrl` (tiles, or an ArcGIS MapService as the whole base) - offline-safe. 'esri'
 * -> the same base with `mapEsriDynamicUrl`'s ArcGIS Server MapService laid over it (offline-safe
 * when pointed at a customer's on-prem server). 'mapbox' -> MapLibre's tilted 3D camera with real
 * building extrusion (`createMapboxDarkStyle`/`createMapboxLightStyle`) - the default, the more
 * impressive view for sites/demos with internet; needs `mapboxAccessToken` (without it, the 'osm'
 * map) and a GPU (without one, Leaflet), so the default can never break a GPU-less or offline
 * deployment - it just renders the same safe map those sites would get anyway.
 */
export type MapBaseLayer = 'osm' | 'esri' | 'mapbox'

const MAP_BASE_LAYERS: readonly MapBaseLayer[] = ['osm', 'esri', 'mapbox']

function readMapBaseLayer(): MapBaseLayer {
  const value = readValue('MAP_BASE_LAYER', 'VITE_MAP_BASE_LAYER', 'mapbox')
  // An unset config defaults to 'mapbox' (see the doc comment above), but a genuinely unrecognized
  // value (a typo, e.g.) degrades to 'osm' instead of also trying 'mapbox' - never let a
  // misconfiguration silently escalate into attempting a GPU/internet-dependent path.
  return (MAP_BASE_LAYERS as readonly string[]).includes(value) ? (value as MapBaseLayer) : 'osm'
}

/**
 * 'keycloak' (default) runs the real OIDC Authorization Code + PKCE flow against
 * `keycloakAuthority`. 'mock' skips the redirect entirely and signs the caller in against a fake
 * in-memory session (see shared/api/authClient.ts) so `pnpm dev`/e2e/CI can run with no live
 * Keycloak at all - MSW's Service Worker cannot intercept a top-level cross-origin navigation to
 * the Keycloak realm, so partial network mocking isn't an option here the way it is for a normal
 * API call. An unrecognized value degrades to 'keycloak', the safe default - a misconfiguration
 * must never silently grant a fake session.
 */
export type AuthMode = 'mock' | 'keycloak'

const AUTH_MODES: readonly AuthMode[] = ['mock', 'keycloak']

function readAuthMode(): AuthMode {
  const value = readValue('AUTH_MODE', 'VITE_AUTH_MODE', 'keycloak')
  return (AUTH_MODES as readonly string[]).includes(value) ? (value as AuthMode) : 'keycloak'
}

export const env = {
  apiBaseUrl: readValue('API_BASE_URL', 'VITE_API_BASE_URL', 'http://localhost:5000/api/v1'),
  apiTimeoutMs: Number(readValue('API_TIMEOUT_MS', 'VITE_API_TIMEOUT_MS', '15000')),
  appName: readValue('APP_NAME', 'VITE_APP_NAME', 'ViTIP.One'),
  authMode: readAuthMode(),
  // Kill switch for the boot-time silent-SSO iframe probe (authClient.ts's trySilentSsoSignin) -
  // on by default (V2.6.0, reversing the V2.2.1 redirect-only decision - see CLAUDE.md's Auth
  // section). A failed probe only ever falls through to today's signinRedirect() flow, but a
  // pathological failure (e.g. a misconfigured CSP blocking the frame, or a self-signed dev
  // certificate the iframe can't get an interstitial bypass for) costs a silent multi-second
  // delay on every refresh with no visible signal - this lets a deployment turn it off without a
  // rebuild, same reasoning as MAP_BASE_LAYER above. Fails open (any value other than the literal
  // string 'false' keeps the probe on) so a typo can't silently reintroduce the old bounce.
  silentSso: readValue('AUTH_SILENT_SSO', 'VITE_AUTH_SILENT_SSO', 'true') !== 'false',
  // Dev fallback points at the realm already provisioned for this project (see one-app's
  // config/cs/One.Bff.Api.json) - a real deployment sets this per-customer via window.__ENV__.
  keycloakAuthority: readValue(
    'KEYCLOAK_AUTHORITY',
    'VITE_KEYCLOAK_AUTHORITY',
    'https://172.30.16.61/realms/ViTIP',
  ),
  keycloakClientId: readValue('KEYCLOAK_CLIENT_ID', 'VITE_KEYCLOAK_CLIENT_ID', 'ViTIPOne'),
  keycloakRedirectUri: readValue(
    'KEYCLOAK_REDIRECT_URI',
    'VITE_KEYCLOAK_REDIRECT_URI',
    `${typeof window !== 'undefined' ? window.location.origin : ''}${ROUTES.authCallback}`,
  ),
  keycloakPostLogoutRedirectUri: readValue(
    'KEYCLOAK_POST_LOGOUT_REDIRECT_URI',
    'VITE_KEYCLOAK_POST_LOGOUT_REDIRECT_URI',
    `${typeof window !== 'undefined' ? window.location.origin : ''}${ROUTES.login}`,
  ),
  // See the MapBaseLayer doc comment above for what each value renders, the default, and the
  // invalid-value fallback.
  mapBaseLayer: readMapBaseLayer(),
  // Dev-only fallback - see the Deployment environment hard rule in CLAUDE.md. Every real
  // deployment is an air-gapped dark site and MUST set this via window.__ENV__ (or
  // VITE_MAP_TILE_URL at build time) to a self-hosted/offline source (e.g. tileserver-gl's
  // vector data) - the public OpenFreeMap server below is unreachable from a dark site and exists
  // only so `pnpm dev` shows a map with zero extra setup.
  // One setting for every map's base, read by widgets/BaseMap with mapTileKind() (mapSource.ts):
  // OpenStreetMap vector data (a TileJSON address, a `.pbf` template) drawn in the VITIP style; a
  // raster template (`…/{z}/{x}/{y}.png`) drawn as tiles; or an ArcGIS Server MapService
  // (`…/arcgis/rest/services/…/MapServer`) - changed at runtime in env.js, no rebuild.
  // An ArcGIS tile address pasted with real numbers (…/MapServer/tile/12/1753/2676) is read as its
  // template (…/tile/{z}/{y}/{x}) - see mapTileTemplate.
  mapTileUrl: mapTileTemplate(
    readValue('MAP_TILE_URL', 'VITE_MAP_TILE_URL', 'https://tiles.openfreemap.org/planet'),
  ),
  // The fonts a vector map's labels are drawn with (MapLibre glyphs: `{fontstack}` / `{range}`),
  // served beside the vector data - tileserver-gl's `…/fonts/{fontstack}/{range}.pbf`. Dev-only
  // default: OpenFreeMap's, like the data above. Unused by a raster or ArcGIS map.
  mapGlyphsUrl: readValue(
    'MAP_GLYPHS_URL',
    'VITE_MAP_GLYPHS_URL',
    'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  ),
  mapAttribution: readValue(
    'MAP_ATTRIBUTION',
    'VITE_MAP_ATTRIBUTION',
    '© OpenStreetMap contributors',
  ),
  // Base URL of an ArcGIS Server MapService rendered as an overlay via react-esri-leaflet's
  // DynamicMapLayer - used by widgets/BaseMap whenever mapBaseLayer is 'esri', and standalone in
  // the UI Components page's Maps tab demo. In a customer environment this points at their
  // on-prem ArcGIS Server (dark-site-safe - it's inside their network, not the public internet).
  // Same dev-only-fallback caveat as mapTileUrl above: the public Esri sample server below is
  // unreachable from a dark site and exists only so the demo renders in dev.
  mapEsriDynamicUrl: readValue(
    'MAP_ESRI_DYNAMIC_URL',
    'VITE_MAP_ESRI_DYNAMIC_URL',
    'https://sampleserver6.arcgisonline.com/arcgis/rest/services/USA/MapServer',
  ),
  // No fallback (empty string = not configured) - this is a commercial, internet-dependent
  // credential (Mapbox-hosted vector tiles, for the optional online "dark 3D with real building
  // heights" style - see the Maps & real-time data section in CLAUDE.md), not something a dark
  // site can rely on. Never hardcode a real value here or in any committed file - set it via
  // window.__ENV__ or a gitignored .env.local's VITE_MAPBOX_ACCESS_TOKEN.
  mapboxAccessToken: readValue('MAPBOX_ACCESS_TOKEN', 'VITE_MAPBOX_ACCESS_TOKEN', ''),
} as const
