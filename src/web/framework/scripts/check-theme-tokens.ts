import { readFileSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Fails the build if a named --spacing-* key is added to theme.css. Tailwind v4
 * resolves max-w, w, and h T-shirt-size utilities from that same --spacing-*
 * namespace, so a custom key silently overrides Tailwind's built-in scale - this
 * broke the entire login page layout once (see CLAUDE.md Theming hard rule).
 * Run via `pnpm run check-theme-tokens` (also part of `pnpm run verify`).
 */
const themePath = join(import.meta.dirname, '..', 'src', 'app', 'styles', 'theme.css')
const css = readFileSync(themePath, 'utf-8')

const matches = [...css.matchAll(/--spacing-[\w-]+\s*:/g)].map((match) => match[0].trim())

if (matches.length > 0) {
  console.error(
    "Found named --spacing-* token(s) in theme.css - these silently override Tailwind v4's built-in " +
      'max-w-*/w-*/h-* scale (see CLAUDE.md Theming hard rule):',
  )
  for (const match of matches) console.error(`  - ${match}`)
  console.error("\nUse Tailwind's default numeric spacing scale (gap-4, p-6, ...) instead.")
  process.exit(1)
}

console.log('theme.css: no named --spacing-* tokens found.')
