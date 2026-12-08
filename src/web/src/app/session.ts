import type { StaticSession } from '@vitip/web-framework/app';
import type { Me, MeMenuNode } from '../hooks';
import { canAccessPath } from '../rights';

/**
 * Decision D-M1: the hub keeps its own cookie sign-in, so the framework's session is built from GET /api/v1/me instead of
 * a Keycloak token + the framework's own /me call. The framework's permission keys are the hub's right keys
 * ("Resource:Action"); the menu is the server-built one (decision D-M2), already filtered by the user's rights.
 */
export function toStaticSession(me: Me): StaticSession {
  return {
    user: { id: String(me.id), displayName: me.displayName, email: me.account },
    permissions: me.rights,
    menu: visibleMenu(me).map(toMenuNode)
  };
}

/**
 * A137: the server menu, kept to the pages the route guard opens (canAccessPath), so an entry never leads to "Access denied"
 * even if the server's copy of the route rules falls behind. A section or group whose own page is closed opens its first entry.
 */
export function visibleMenu(me: Me): MeMenuNode[] {
  const prune = (n: MeMenuNode): MeMenuNode | null => {
    const children = n.children?.map(prune).filter((c): c is MeMenuNode => c !== null);
    if (n.children && !children?.length) return null;
    if (!n.route || canAccessPath(me, n.route)) return { ...n, children: children?.length ? children : undefined };
    return children?.length ? { ...n, route: children[0].route, children } : null;
  };
  return (me.menu ?? []).map(prune).filter((n): n is MeMenuNode => n !== null);
}

type FrameworkMenuNode = StaticSession['menu'][number];

function toMenuNode(n: MeMenuNode): FrameworkMenuNode {
  return {
    id: n.id,
    labelKey: n.labelKey,
    icon: n.icon,
    route: n.route,
    submenu: n.submenu === 'sidebar' || n.submenu === 'bar' ? n.submenu : undefined,
    children: n.children?.map(toMenuNode)
  };
}

/** The menu's English labels, keyed like the framework expects them (labelKey), for the hub's `app` i18n namespace. */
export function menuLabels(menu: MeMenuNode[] | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (nodes: MeMenuNode[]) => nodes.forEach(n => { out[n.labelKey] = n.label; if (n.children) walk(n.children); });
  walk(menu ?? []);
  return out;
}

const routeActive = (route: string, pathname: string) => pathname === route || pathname.startsWith(`${route}/`);
const holds = (n: MeMenuNode, pathname: string): boolean =>
  (!!n.route && routeActive(n.route, pathname)) || (n.children ?? []).some(c => holds(c, pathname));

/**
 * UX-001: the label of the header section a page belongs to, chosen as the framework's top navigation chooses its marked area
 * (widgets/TopNavMenu findActiveAreaId: the first section whose route, or one of its pages' routes, is the path or a parent of it).
 */
export function currentSection(menu: MeMenuNode[] | undefined, pathname: string): string | undefined {
  return (menu ?? []).find(s => holds(s, pathname))?.label;
}
