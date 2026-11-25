// Stamps the theme on <html> before first paint so the dark default doesn't
// flash the light theme while the app bundle loads (ThemeEffect alone runs too
// late for that). Loaded as a BLOCKING classic <script> in index.html's <head>
// - same self-hosted pattern as /env.js - rather than inline: the production
// CSP is script-src 'self' with no 'unsafe-inline' and no hash to keep in sync
// (see nginx-security-headers.conf.template), so index.html must contain no
// inline scripts.
// Must mirror getInitialMode() in src/features/theme-toggle/model/themeSlice.ts
// (stored choice wins, otherwise dark; OS prefers-color-scheme deliberately
// ignored - see the Theming rule in CLAUDE.md).
// A published brand (localStorage 'vitip-branding', see entities/branding) can set the default -
// 'device' follows the OS - and lock it, overriding the stored choice.
;(function () {
  var stored = null
  var brand = null
  try {
    stored = window.localStorage.getItem('vitip-theme')
    brand = JSON.parse(window.localStorage.getItem('vitip-branding') || 'null')
  } catch (e) {
    /* storage unavailable or unreadable - fall through to the default */
  }
  var fallback = 'dark'
  if (brand && brand.defaultTheme === 'light') fallback = 'light'
  if (brand && brand.defaultTheme === 'device' && window.matchMedia) {
    fallback = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }
  var locked = !!brand && brand.canChangeTheme === false
  document.documentElement.dataset.theme =
    !locked && (stored === 'light' || stored === 'dark') ? stored : fallback
})()
