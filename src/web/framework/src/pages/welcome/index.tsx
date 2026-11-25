import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Typography,
} from '@/shared/ui'

// Not UI copy: a code sample, kept out of JSX text nodes (the i18n literal-string rule) on purpose.
const USAGE_SNIPPET = `// package.json - an exact workspace pin (pnpm check-framework-pin guards it)
"@vitip/web-framework": "workspace:${__APP_VERSION__}"

// src/app/model/index.ts
export const store = createFrameworkStore({ reducers: { /* your slices */ } })

// src/app/router/index.tsx
export const router = createFrameworkRouter({ authenticatedRoutes })

// src/app/App.tsx
<AppProviders store={store}><RouterProvider router={router} /></AppProviders>

// anywhere in the app
import { Button, DataTable } from '@vitip/web-framework/ui'`

/**
 * The framework's own home page - what its standalone host (`framework/dev`) opens on. Describes
 * what the package contains and how an application consumes it; the version comes from the host's
 * `__APP_VERSION__` define (the framework's package.json version in the standalone host).
 */
export default function WelcomePage() {
  const { t } = useTranslation()

  const contents = [
    t('welcome.contents.theme', 'Theme tokens, dark/light modes, fonts, RTL - one theme.css'),
    t('welcome.contents.ui', 'The shared/ui component library (forms, tables, charts, maps, ...)'),
    t(
      'welcome.contents.shell',
      'The application shell: header, top nav, mobile drawer, floating nav, breadcrumbs, footer, focus mode',
    ),
    t('welcome.contents.auth', 'Keycloak OIDC auth, the /me session bootstrap, route guards'),
    t('welcome.contents.factories', 'createFrameworkStore / createFrameworkRouter / pageRoute'),
    t('welcome.contents.i18n', 'i18n infrastructure with lazy-loaded namespaces'),
    t('welcome.contents.tooling', 'Test utilities and shareable ESLint / TypeScript configs'),
  ]

  const hostContract = [
    t('welcome.contract.version', '__APP_VERSION__ - a Vite define from your package.json version'),
    t('welcome.contract.i18n', 'initI18n({ loaders }) called once from your entry point'),
    t('welcome.contract.store', 'A store from createFrameworkStore(), handed to AppProviders'),
    t('welcome.contract.router', 'createFrameworkRouter({ authenticatedRoutes }) with your pages'),
    t('welcome.contract.public', 'theme-init.js and silent-callback.{html,js} served from public/'),
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <Typography variant="headline">{t('welcome.title', 'ViTIP Web Framework')}</Typography>
          <Badge variant="secondary">{`v${__APP_VERSION__}`}</Badge>
        </div>
        <Typography variant="body" className="max-w-3xl text-muted-foreground">
          {t(
            'welcome.intro',
            'The reusable foundation every ViTIP web application is built on. Applications consume it from source as a pnpm workspace package - a component added here is importable in an application immediately, and a theme, font or menu change is made once, here.',
          )}
        </Typography>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t('welcome.contentsTitle', "What's inside")}</CardTitle>
            <CardDescription>
              {t(
                'welcome.contentsHint',
                'Everything below lives under framework/src, laid out as Feature-Sliced Design layers.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 ps-5">
              {contents.map((item) => (
                <li key={item}>
                  <Typography variant="body">{item}</Typography>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t('welcome.contractTitle', 'What an application provides')}</CardTitle>
            <CardDescription>
              {t(
                'welcome.contractHint',
                'The host contract - the few things the framework expects from the application around it.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 ps-5">
              {hostContract.map((item) => (
                <li key={item}>
                  <Typography variant="body">{item}</Typography>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('welcome.usageTitle', 'Using it in an application')}</CardTitle>
          <CardDescription>
            {t(
              'welcome.usageHint',
              'Three small files compose an application on the framework; everything else is imported through the package subpaths.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-md bg-muted p-4 text-sm" dir="ltr">
            <code>{USAGE_SNIPPET}</code>
          </pre>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('welcome.standaloneTitle', 'This standalone host')}</CardTitle>
          <CardDescription>
            {t(
              'welcome.standaloneHint',
              'The framework is running on its own here: a hardcoded two-entry menu and a static session - no identity provider and no API are ever called from this host. Only applications built on the framework talk to an API.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link to="/ui-components">
              {t('welcome.openShowcase', 'Open the UI components showcase')}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
