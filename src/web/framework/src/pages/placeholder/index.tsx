import { useLocation } from 'react-router'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardHeader, CardTitle, Typography } from '@/shared/ui'
import { useMenu, type MenuNode } from '@/entities/menu'

function findNodeByRoute(nodes: MenuNode[], route: string): MenuNode | undefined {
  for (const node of nodes) {
    if (node.route === route) return node
    if (node.children) {
      const found = findNodeByRoute(node.children, route)
      if (found) return found
    }
  }
  return undefined
}

/**
 * Catch-all for any menu-provided route that doesn't have a real page yet.
 * The matched title comes from the login API's menu (Redux state), never a
 * hardcoded path list - see docs/PROJECT_PLAN.md - "Dynamic, security-driven
 * menu". Paths that don't match any menu item (a mistyped URL, not something
 * the menu ever pointed to) fall through to not-found messaging - this is
 * the app's only 404 surface (logged-out visitors are redirected to /login
 * by CatchAllRoute before ever seeing one).
 */
export default function PlaceholderPage() {
  const { t } = useTranslation()
  const location = useLocation()
  const items = useMenu()
  const node = findNodeByRoute(items, location.pathname)

  if (!node) {
    return (
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <Typography variant="headline">{t('common.pageNotFound', 'Page not found')}</Typography>
        <Typography variant="hint">
          {t('common.pageNotFoundHint', "The page you're looking for doesn't exist or has moved.")}
        </Typography>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Typography variant="headline">{t(node.labelKey)}</Typography>
      <Card>
        <CardHeader>
          <CardTitle>{t('placeholder.comingSoonTitle', 'Coming soon')}</CardTitle>
        </CardHeader>
        <CardContent>
          <Typography variant="hint">
            {t('placeholder.comingSoonHint', "This screen is on the roadmap and isn't built yet.")}
          </Typography>
        </CardContent>
      </Card>
    </div>
  )
}
