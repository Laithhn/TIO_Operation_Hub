/** Resolves a CSS custom property (e.g. `var(--success)`) to a concrete colour.
 *
 * Leaflet writes `pathOptions.color`/`fillColor` onto the SVG path as *presentation attributes*
 * (`stroke="…"`, `fill="…"`), and MapLibre takes a line's colour as a paint value - neither
 * resolves a `var()` reference, so every pin and route silently fell back to a default instead of
 * its token colour. DOM markers (MapLibre's, Leaflet's divIcons) never had the bug because they
 * set the token as an inline `style`, where `var()` does resolve.
 *
 * Probes `document.documentElement`, which is where the theme tokens live and is available on the
 * very first render. Recomputed on every render, so a theme switch (which re-renders via useTheme)
 * re-resolves each token to its new value. An unknown token stays as written. */
export function resolveColor(color: string): string {
  const token = /^var\((--[^),]+)\)$/.exec(color.trim())?.[1]
  if (!token) return color
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim() || color
}
