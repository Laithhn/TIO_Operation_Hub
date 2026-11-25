import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router';
import type { SectionRailView } from '@vitip/web-framework/widgets/SectionRail';

// The tree and the configuration registry load with the first configuration page, not with the first screen (GUI-13 entry budget).
const ConfigRail = lazy(() => import('./ConfigRail').then(m => ({ default: m.ConfigRail })));

/** The configuration pages: /admin/config/... and the three system pages of the registry's System category (configRegistry.ts). */
const CONFIG_PATH = /^\/admin\/(config(\/|$)|policies\/?$|jira\/?$|settings\/?$)/;

/** The section rail's top slot (A128): the Configuration tree on the configuration pages, in the open rail and its hover peek only. */
export function ConfigRailTop({ view }: { view: SectionRailView }) {
  const { pathname } = useLocation();
  if (view === 'collapsed' || !CONFIG_PATH.test(pathname)) return null;
  return <Suspense fallback={null}><ConfigRail /></Suspense>;
}
