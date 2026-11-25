import fs from 'node:fs'
import path from 'node:path'
import type { NodePlopAPI } from 'plop'

function camelCase(kebab: string): string {
  return kebab.replace(/-([a-z0-9])/g, (_, char: string) => char.toUpperCase())
}

export interface RegisterPageGeneratorOptions {
  /** The application's own locale codes, e.g. ['en', 'ar']. */
  locales: readonly string[]
}

/**
 * Registers the `page` generator (`pnpm gen:page`) an application's `plopfile.ts` exposes.
 * Scaffolds `src/pages/<name>/{index.tsx,Skeleton.tsx,index.test.tsx}` from this package's own
 * `plop-templates/page/*.hbs`, wires the route into `src/app/router/appRoutes.ts` (via that
 * file's `// plop:skeleton-import` / `// plop:route` marker comments - load-bearing, never
 * remove them), and adds the page's title key to every one of the application's locale files.
 */
export function registerPageGenerator(
  plop: NodePlopAPI,
  { locales }: RegisterPageGeneratorOptions,
): void {
  // Adds the page's title key to EVERY locale file, keeping `pnpm check-i18n-parity` green from
  // the moment the page is generated. Non-English locales get the English title as a placeholder
  // value - translate it when the page ships real copy.
  plop.setActionType('add-locale-title', (answers) => {
    const { name, title } = answers as { name: string; title: string }
    const key = camelCase(name)
    for (const locale of locales) {
      const file = path.join(process.cwd(), 'src/shared/i18n/locales', locale, 'app.json')
      const json = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>
      const pages = (json.pages ?? {}) as Record<string, unknown>
      pages[key] = { ...(pages[key] as object | undefined), title }
      json.pages = pages
      fs.writeFileSync(file, JSON.stringify(json, null, 2) + '\n')
    }
    return `added pages.${key}.title to ${locales.map((l) => `${l}/app.json`).join(', ')} (non-English values are placeholders - translate them)`
  })

  plop.setGenerator('page', {
    description:
      'Scaffold a new src/pages/<name> folder (index.tsx, Skeleton.tsx, test), wire its route into appRoutes.ts, and add its title key to every locale file',
    prompts: [
      {
        type: 'input',
        name: 'name',
        message: 'Page folder name (kebab-case, e.g. user-list):',
      },
      {
        type: 'input',
        name: 'title',
        message: 'Page title (used as the default heading text):',
      },
    ],
    actions: [
      {
        type: 'add',
        path: 'src/pages/{{dashCase name}}/index.tsx',
        templateFile: 'node_modules/@vitip/web-framework/plop-templates/page/index.tsx.hbs',
      },
      {
        type: 'add',
        path: 'src/pages/{{dashCase name}}/Skeleton.tsx',
        templateFile: 'node_modules/@vitip/web-framework/plop-templates/page/Skeleton.tsx.hbs',
      },
      {
        type: 'add',
        path: 'src/pages/{{dashCase name}}/index.test.tsx',
        templateFile: 'node_modules/@vitip/web-framework/plop-templates/page/index.test.tsx.hbs',
      },
      // Wire the route into the authenticated shell so the page is reachable (and gets the
      // pending-navigation Skeleton treatment - see AppLayout) without any hand-editing. Both
      // markers are load-bearing comments in appRoutes.ts - the inserts land immediately above
      // them.
      {
        type: 'modify',
        path: 'src/app/router/appRoutes.ts',
        pattern: /(\/\/ plop:skeleton-import[^\n]*)/,
        template:
          "import {{pascalCase name}}PageSkeleton from '@app/pages/{{dashCase name}}/Skeleton'\n$1",
      },
      {
        type: 'modify',
        path: 'src/app/router/appRoutes.ts',
        pattern: /( *)(\/\/ plop:route[^\n]*)/,
        template:
          "$1pageRoute({\n$1  path: '{{dashCase name}}',\n$1  page: () => import('@app/pages/{{dashCase name}}'),\n$1  Skeleton: {{pascalCase name}}PageSkeleton,\n$1}),\n$1$2",
      },
      { type: 'add-locale-title' },
      // Not automatable (menu-driven / judgment calls) - print the remaining checklist from
      // CLAUDE.md's "Adding a new page" + Testing sections.
      () =>
        [
          'Remaining manual steps:',
          '  1. The page only appears in the sidebar once the real GET /me response menu includes',
          "     its route (tests: the framework's test-utils MSW handlers / e2e page.route stand in for this).",
          "  2. Extend e2e/accessibility.spec.ts's page list.",
          '  3. Translate the placeholder title in non-English locale files.',
        ].join('\n'),
    ],
  })
}
