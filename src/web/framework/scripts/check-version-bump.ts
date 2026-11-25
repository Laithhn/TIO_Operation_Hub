import { spawnSync } from 'node:child_process'
import { join } from 'node:path'

/**
 * The framework's version-bump gate - the same rule as the application's
 * scripts/check-version-bump.ts, scoped to this package: fails if a pushed commit changes
 * tracked files under framework/ but leaves framework/package.json's "version" untouched, or
 * bumps it without a matching row in framework/README.md's History table. Pipeline-only (compares
 * HEAD against its parent commit). Every git path here is relative to this package's root, so the
 * script works both nested inside an application's repo (`git diff --relative`, `HEAD:./...`) and
 * once the framework is a repository of its own.
 */
const packageRoot = join(import.meta.dirname, '..')

// See the application's copy for why maxBuffer is raised (README History tables get big).
const MAX_BUFFER = 50 * 1024 * 1024

function git(args: string[]): string {
  const result = spawnSync('git', args, {
    cwd: packageRoot,
    encoding: 'utf-8',
    maxBuffer: MAX_BUFFER,
  })
  if (result.status !== 0) {
    throw new Error(`git ${args.join(' ')} failed: ${result.stderr}`)
  }
  return result.stdout.trim()
}

function tryGit(args: string[]): string | null {
  const result = spawnSync('git', args, {
    cwd: packageRoot,
    encoding: 'utf-8',
    maxBuffer: MAX_BUFFER,
  })
  return result.status === 0 ? result.stdout.trim() : null
}

const parentSha = tryGit(['rev-parse', 'HEAD~1'])
if (parentSha === null) {
  console.log('No parent commit (initial commit) - skipping framework version-bump check.')
  process.exit(0)
}

const ignoredPrefixes = ['coverage/', 'test-results/', '.scannerwork/']

// `--relative` + `-- .` : only files under this package, as package-relative paths.
const changedFiles = git(['diff', '--name-only', '--relative', parentSha, 'HEAD', '--', '.'])
  .split('\n')
  .filter((path) => path.length > 0)
  .filter((path) => !ignoredPrefixes.some((prefix) => path.startsWith(prefix)))

if (changedFiles.length === 0) {
  console.log('No framework changes vs. parent commit - skipping framework version-bump check.')
  process.exit(0)
}

function readJsonVersion(ref: string): string {
  // `./` makes the path relative to the git cwd (this package), not the repository root.
  const raw = git(['show', `${ref}:./package.json`])
  return (JSON.parse(raw) as { version: string }).version
}

const oldVersion = tryGit(['show', `${parentSha}:./package.json`])
  ? readJsonVersion(parentSha)
  : undefined
const newVersion = readJsonVersion('HEAD')

if (oldVersion === newVersion) {
  console.error(
    `framework/package.json's version is still ${newVersion}, but this commit changes tracked framework files:\n` +
      changedFiles.map((f) => `  - framework/${f}`).join('\n') +
      "\n\nEvery framework change bumps its version (and the application's workspace pin) - see CLAUDE.md's Framework package section.",
  )
  process.exit(1)
}

const readme = git(['show', 'HEAD:./README.md'])
const escapedVersion = newVersion.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const hasHistoryRow = new RegExp(`\\*\\*V${escapedVersion}\\*\\*`).test(readme)

if (!hasHistoryRow) {
  console.error(
    `framework/package.json's version was bumped to ${newVersion}, but framework/README.md's History ` +
      `table has no "**V${newVersion}**" row - see CLAUDE.md's Versioning hard rule.`,
  )
  process.exit(1)
}

console.log(
  `Framework version bump OK: ${oldVersion ?? '(new)'} -> ${newVersion}, README history row present.`,
)
