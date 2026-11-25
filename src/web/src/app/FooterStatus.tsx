import { useQuery } from '@tanstack/react-query';
import { Bell, Search, Sparkles } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { FooterStatusBar, type FooterStatusItem } from '@vitip/web-framework/widgets/AppFooter';
import { get } from '../api';
import { useMe } from '../hooks';
import { hasRight } from '../rights';
import { LegacyScope } from '../vt/LegacyScope';

// Loaded when first opened, as in the old shell (GUI-13), to keep the entry chunk inside its budget.
const SearchPalette = lazy(() => import('../ui/SearchPalette').then(m => ({ default: m.SearchPalette })));
const WhatsNewDialog = lazy(() => import('../ui/WhatsNewDialog').then(m => ({ default: m.WhatsNewDialog })));
const SEEN = 'tiohub.whats-new.seen';

/**
 * The hub's own cells in the framework footer (its `footerStatus` slot; the framework header has no application slot):
 * search (Ctrl+K or /), unread notifications and What's new. They replace the old shell's header search, bell and footer link.
 */
export function FooterStatus() {
  const me = useMe().data;
  const navigate = useNavigate();
  const [palette, setPalette] = useState(false);
  const [whatsNew, setWhatsNew] = useState(false);
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem(SEEN); } catch { return null; } });
  const canNotify = hasRight(me, 'Notifications', 'View');
  const unread = useQuery({ queryKey: ['notifications', 'count'], queryFn: () => get<{ count: number }>('/notifications/unread-count'), refetchInterval: 60_000, refetchOnWindowFocus: true, enabled: canNotify });

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); setPalette(true); }
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, []);

  const version = me?.app.version ?? '';
  const count = unread.data?.count ?? 0;
  const items: FooterStatusItem[] = [
    { id: 'search', icon: Search, label: 'Search', summary: 'Search clients, tickets, environments and pages (Ctrl+K or /)', onActivate: () => setPalette(true) },
    ...(canNotify ? [{
      id: 'notifications', icon: Bell, label: 'Notifications', value: unread.isSuccess ? String(count) : '?',
      tone: count > 0 ? 'warning' as const : 'neutral' as const,
      summary: count > 0 ? `${count} unread notification${count === 1 ? '' : 's'}` : 'No unread notifications',
      onActivate: () => void navigate('/notifications')
    }] : []),
    { id: 'whats-new', icon: Sparkles, label: "What's new", value: seen !== version ? 'new' : undefined, summary: `Changes in version ${version}`, end: true,
      onActivate: () => { setWhatsNew(true); setSeen(version); try { localStorage.setItem(SEEN, version); } catch { /* private browsing */ } } }
  ];

  return <>
    <FooterStatusBar items={items} label="TIO Operations Hub status" />
    {palette && <Suspense fallback={null}><LegacyScope><SearchPalette onClose={() => setPalette(false)} onNavigate={() => setPalette(false)} /></LegacyScope></Suspense>}
    {whatsNew && <Suspense fallback={null}><LegacyScope><WhatsNewDialog version={version} onClose={() => setWhatsNew(false)} /></LegacyScope></Suspense>}
  </>;
}
