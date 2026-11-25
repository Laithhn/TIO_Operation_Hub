import { readdirSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

/**
 * Fails the build if any page under src/pages is missing a test file.
 * Run via `pnpm run test:enforce-pages` (also part of `pnpm run verify`).
 *
 * Pages may be grouped in folders (`src/pages/enforcement/evidence-review/incident`). A folder is a PAGE when it has an
 * `index.ts`/`index.tsx` (its public API) or a test file of its own; a page passes when a
 * `*.test.ts(x)` exists anywhere inside it (e.g. `incident/ui/page.test.tsx`). A folder that is
 * not a page is a GROUP, and every folder inside it is checked the same way. A group with no
 * folders inside it fails too - otherwise an untested page without an index would slip through.
 *
 * Shared between this package and a consuming application (which invokes it as
 * `tsx node_modules/@vitip/web-framework/scripts/enforce-page-tests.ts`) - resolved from
 * `process.cwd()`, not this file's own location, so it always checks whichever package's
 * `package.json` script invoked it, not this package's own tree.
 */
const pagesDir = join(process.cwd(), 'src', 'pages')

const TEST_FILE = /\.test\.(ts|tsx)$/
const INDEX_FILE = /^index\.(ts|tsx)$/

function subfolders(dir: string): string[] {
  return readdirSync(dir)
    .map((entry) => join(dir, entry))
    .filter((path) => statSync(path).isDirectory())
}

function hasTestInside(dir: string): boolean {
  const entries = readdirSync(dir)
  return (
    entries.some((file) => TEST_FILE.test(file)) ||
    subfolders(dir).some((folder) => hasTestInside(folder))
  )
}

const pages: string[] = []
const missing: string[] = []

function check(dir: string): void {
  const files = readdirSync(dir)
  const isPage = files.some((file) => INDEX_FILE.test(file) || TEST_FILE.test(file))
  const inner = subfolders(dir)
  const name = relative(process.cwd(), dir).replaceAll('\\', '/')

  if (isPage) {
    pages.push(name)
    if (!hasTestInside(dir)) missing.push(name)
  } else if (inner.length === 0) {
    missing.push(name)
  } else {
    for (const folder of inner) check(folder)
  }
}

for (const folder of subfolders(pagesDir)) check(folder)

if (missing.length > 0) {
  console.error('The following pages are missing a *.test.tsx file:')
  for (const folder of missing) console.error(`  - ${folder}`)
  console.error(
    '\nA page is a folder with an index.ts(x); its test can be anywhere inside it. ' +
      'A folder without an index is a group and must contain pages.',
  )
  console.error('Run `pnpm gen:page` to scaffold new pages with a test file included.')
  process.exit(1)
}

console.log(`All ${pages.length} page(s) under src/pages have a test file.`)
