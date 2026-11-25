import type { MenuNode } from '@/entities/menu'
import type { StaticSession } from '@/features/auth'

/** The host's pages - every domain below offers this same set for now, until each domain gets
 * its own pages. */
const PAGES: MenuNode[] = [
  {
    id: 'home',
    labelKey: 'nav.home',
    icon: 'house',
    route: '/',
    requiredPermission: 'home.view',
  },
  {
    id: 'ui-components',
    labelKey: 'nav.uiComponents',
    icon: 'layout-grid',
    route: '/ui-components',
    requiredPermission: 'ui-components.view',
  },
  // A single page with no submenu. It has no real page component in this host yet, so the
  // shell's catch-all renders it as a placeholder titled from this menu node.
  {
    id: 'command-center',
    labelKey: 'nav.commandCenter',
    icon: 'layout-dashboard',
    route: '/command-center',
  },
]

/** The domains the centre logo's picker offers (depth-0 of the menu - see isDomainMenu). */
const DOMAINS: Pick<MenuNode, 'id' | 'labelKey' | 'icon' | 'descriptionKey'>[] = [
  {
    id: 'dashboard',
    labelKey: 'nav.domains.dashboard',
    icon: 'layout-grid',
    descriptionKey: 'nav.domainDescriptions.dashboard',
  },
  {
    id: 'enforcement',
    labelKey: 'nav.domains.enforcement',
    icon: 'shield-check',
    descriptionKey: 'nav.domainDescriptions.enforcement',
  },
  {
    id: 'intelligence',
    labelKey: 'nav.domains.intelligence',
    icon: 'database',
    descriptionKey: 'nav.domainDescriptions.intelligence',
  },
  {
    id: 'monitoring',
    labelKey: 'nav.domains.monitoring',
    icon: 'cctv',
    descriptionKey: 'nav.domainDescriptions.monitoring',
  },
  {
    id: 'diagnostics',
    labelKey: 'nav.domains.diagnostics',
    icon: 'activity',
    descriptionKey: 'nav.domainDescriptions.diagnostics',
  },
  {
    id: 'configuration',
    labelKey: 'nav.domains.configuration',
    icon: 'sliders-horizontal',
    descriptionKey: 'nav.domainDescriptions.configuration',
  },
  {
    id: 'administration',
    labelKey: 'nav.domains.administration',
    icon: 'user-cog',
    descriptionKey: 'nav.domainDescriptions.administration',
  },
  {
    id: 'ai-assistant',
    labelKey: 'nav.domains.aiAssistant',
    icon: 'brain-circuit',
    descriptionKey: 'nav.domainDescriptions.aiAssistant',
  },
]

/** Copies `nodes` with ids prefixed by the owning domain, so ids stay unique across domains. */
function scopeToDomain(domainId: string, nodes: MenuNode[]): MenuNode[] {
  return nodes.map((node) => ({
    ...node,
    id: `${domainId}.${node.id}`,
    children: node.children && scopeToDomain(domainId, node.children),
  }))
}

/**
 * The standalone host's session - hardcoded on purpose. The framework never talks to an identity
 * provider or an API on its own; only applications built on it do (through `useAuthBootstrap` and
 * `GET /me`). Label keys resolve in the host's own `host` i18n namespace (dev/locales).
 */
export const hostSession: StaticSession = {
  user: { id: 'framework', displayName: 'Framework Host', email: 'framework@vitronic.local' },
  permissions: ['home.view', 'ui-components.view'],
  menu: DOMAINS.map((domain) => ({ ...domain, children: scopeToDomain(domain.id, PAGES) })),
}
