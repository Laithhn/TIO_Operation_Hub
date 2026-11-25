let cached: boolean | null = null

/** Asks the browser for a GPU-backed context only: with this set, a machine that would draw WebGL
 * in software (SwiftShader, a GPU-less VM or RDP desktop) returns no context at all. */
const HARDWARE_ONLY: WebGLContextAttributes = { failIfMajorPerformanceCaveat: true }

/**
 * Feature-detects hardware WebGL2 before ever offering a MapLibre map - see the Deployment
 * environment hard rule in CLAUDE.md (most dark-site client hardware has no GPU, and WebGL is
 * often disabled or falls back to slow software rendering on virtualized/RDP desktops). Software
 * WebGL counts as unsupported (`failIfMajorPerformanceCaveat`): BaseMap would otherwise pick
 * MapLibre on a GPU-less machine and draw every frame on the CPU, instead of the Leaflet map that
 * is made for it. WebGL2 only (not falling back to a WebGL1 context) since maplibre-gl v6 made
 * WebGL2 mandatory - a WebGL1-only machine would previously pass this check and then render
 * nothing. Cached after the first call since support can't change mid-session.
 */
export function isWebglSupported(): boolean {
  if (cached != null) return cached

  try {
    const canvas = document.createElement('canvas')
    cached = !!canvas.getContext('webgl2', HARDWARE_ONLY)
  } catch {
    cached = false
  }

  return cached
}
