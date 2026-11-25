import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

/**
 * Fails the build if locale JSON files for the same namespace have different
 * key sets across languages. CLAUDE.md's i18n hard rule requires every new
 * key to be added to every locale, and nothing else enforces that.
 * Run via `pnpm run check-i18n-parity` (also part of `pnpm run verify`).
 *
 * Shared between this package and a consuming application (which invokes it as
 * `tsx node_modules/@vitip/web-framework/scripts/check-i18n-parity.ts`) - resolved from
 * `process.cwd()`, not this file's own location, so it always checks whichever package's
 * `package.json` script invoked it, not this package's own tree.
 */
const localesDir = join(process.cwd(), 'src', 'shared', 'i18n', 'locales')

function flattenKeys(value: unknown, prefix = ''): string[] {
  if (typeof value !== 'object' || value === null) return [prefix]
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    flattenKeys(child, prefix ? `${prefix}.${key}` : key),
  )
}

const languages = readdirSync(localesDir).filter((entry) =>
  statSync(join(localesDir, entry)).isDirectory(),
)

if (languages.length === 0) {
  console.error(`No locale directories found under ${localesDir}`)
  process.exit(1)
}

const [referenceLanguage, ...otherLanguages] = languages
const namespaces = readdirSync(join(localesDir, referenceLanguage)).filter((file) =>
  file.endsWith('.json'),
)

let hasMismatch = false

for (const namespace of namespaces) {
  const referenceKeys = new Set(
    flattenKeys(JSON.parse(readFileSync(join(localesDir, referenceLanguage, namespace), 'utf-8'))),
  )

  for (const language of otherLanguages) {
    const filePath = join(localesDir, language, namespace)
    const keys = new Set(flattenKeys(JSON.parse(readFileSync(filePath, 'utf-8'))))

    const missing = [...referenceKeys].filter((key) => !keys.has(key))
    const extra = [...keys].filter((key) => !referenceKeys.has(key))

    if (missing.length > 0 || extra.length > 0) {
      hasMismatch = true
      console.error(
        `Key mismatch in ${namespace} between "${referenceLanguage}" and "${language}":`,
      )
      for (const key of missing) console.error(`  - missing in ${language}: ${key}`)
      for (const key of extra)
        console.error(`  - extra in ${language} (missing in ${referenceLanguage}): ${key}`)
    }
  }
}

if (hasMismatch) {
  console.error('\nEvery i18n key must exist in every locale - see CLAUDE.md i18n hard rule.')
  process.exit(1)
}

console.log(
  `All locale files (${languages.join(', ')}) have matching keys across ${namespaces.length} namespace(s).`,
)
