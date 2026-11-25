import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { vtStore } from './store';

/**
 * VITIP.ONE migration (M2-M7): a page not migrated yet, rendered inside the framework shell. The framework's AppProviders
 * puts its own Redux store in context, so the legacy VtWebGuiFramework components get theirs back here, and the legacy
 * kit's base rules apply only inside `.legacy-page` (styles/kit.scss). `canvas` gives a whole page its own light ground: the
 * legacy pages are light-only, while the framework shell may be dark. Removed with the last legacy page (M8).
 */
export function LegacyScope({ children, canvas = false, className }: { children: ReactNode; canvas?: boolean; className?: string }) {
  return <Provider store={vtStore()}><div className={['legacy-page', canvas && 'legacy-canvas', className].filter(Boolean).join(' ')}>{children}</div></Provider>;
}
