import { useQuery } from '@tanstack/react-query';
import { Bell, Plus, Search, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { FooterStatusBar, type FooterStatusItem } from '@vitip/web-framework/widgets/AppFooter';
import { get } from '../api';
import { useMe } from '../hooks';
import { hasRight } from '../rights';
import { LoadBoundary } from '../ui/LoadBoundary';
import { LegacyScope } from '../vt/LegacyScope';

// Loaded when first opened, as in the old shell (GUI-13), to keep the entry chunk inside its budget.
const SearchPalette = lazy(() => import('../ui/SearchPalette').then(m => ({ default: m.SearchPalette })));
// UX-003: the notifications pop-up (A72) and the notifications center are one lazy chunk, loaded when the pop-up first opens.
const NotificationPopover = lazy(() => import('../pages/Notifications').then(m => ({ default: m.NotificationPopover })));
const WhatsNewDialog = lazy(() => import('../ui/WhatsNewDialog').then(m => ({ default: m.WhatsNewDialog })));
const SEEN = 'tiohub.whats-new.seen';
/** The footer's notifications cell (its name starts with the label; the framework appends the summary). */
const bellCell = () => document.querySelector<HTMLElement>('footer button[aria-label^="Notifications"]');

/**
 * The A72 notifications pop-up, opened from the footer cell (the old header bell's place): above the footer, starting at the cell.
 * Escape closes it and returns focus to the cell; a click outside closes it (a click on the cell toggles it).
 */
function FooterNotifications({ onClose }: { onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const [left] = useState(() => Math.max(8, Math.min(bellCell()?.getBoundingClientRect().left ?? 8, window.innerWidth - 468)));
  useEffect(() => {
    const away = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!root.current?.contains(t) && !bellCell()?.contains(t)) onClose();
    };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { onClose(); bellCell()?.focus(); } };
    document.addEventListener('mousedown', away); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', esc); };
  }, [onClose]);
  return (
    <LegacyScope>
      <div className="bell hub-footer-bell" ref={root} style={{ left }}>
        <LoadBoundary className="bell-pop">
          <Suspense fallback={<div className="bell-pop ntf-pop" role="dialog" aria-label="Notifications" aria-busy="true"><div className="state-msg"><span className="spin" /> Loading…</div></div>}>
            <NotificationPopover onClose={onClose} />
          </Suspense>
        </LoadBoundary>
      </div>
    </LegacyScope>
  );
}

/**
 * The hub's own cells in the framework footer (its `footerStatus` slot; the framework header has no application slot):
 * quick create (+ New), search (Ctrl+K or /), unread notifications (with the A72 pop-up) and What's new. They replace the old shell's header search, bell and footer link.
 */
export function FooterStatus() {
  const me = useMe().data;
  const [palette, setPalette] = useState(false);
  // Where focus goes back when search closes (as in the old shell): the element that had it, else the footer's search cell.
  const paletteOpen = useRef(false);
  const returnTo = useRef<HTMLElement | null>(null);
  const openPalette = useCallback(() => {
    if (paletteOpen.current) return;   // pressed again while open: keep the first place to return to
    const active = document.activeElement as HTMLElement | null;
    returnTo.current = active && active !== document.body ? active : null;
    paletteOpen.current = true;
    setPalette(true);
  }, []);
  const closePalette = useCallback((then: () => HTMLElement | null) => {
    paletteOpen.current = false;
    setPalette(false);
    requestAnimationFrame(() => then()?.focus());
  }, []);
  const back = () => (returnTo.current?.isConnected ? returnTo.current : document.querySelector<HTMLElement>('footer button[aria-label^="Search"]'));
  // A result opens another page: focus moves to that page, as a link would take it.
  const toPage = () => { const m = document.querySelector<HTMLElement>('main'); if (m) m.tabIndex = -1; return m; };
  const [whatsNew, setWhatsNew] = useState(false);
  const [bell, setBell] = useState(false);
  const navigate = useNavigate();
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem(SEEN); } catch { return null; } });
  const canNotify = hasRight(me, 'Notifications', 'View');
  const unread = useQuery({ queryKey: ['notifications', 'count'], queryFn: () => get<{ count: number }>('/notifications/unread-count'), refetchInterval: 60_000, refetchOnWindowFocus: true, enabled: canNotify });

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (e.key === '/' && !typing && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); openPalette(); }
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [openPalette]);

  const closeBell = useCallback(() => setBell(false), []);
  const version = me?.app.version ?? '';
  const count = unread.data?.count ?? 0;
  // The old header's "+ New" quick create: each entry only for those who may create that record.
  const create = ([
    ['Client', '/clients/new', hasRight(me, 'ClientStructure', 'Create')],
    ['Environment', '/environments/new', hasRight(me, 'Environments', 'Create')],
    ['Ticket', '/cases/new', hasRight(me, 'Cases', 'Create')],
    ['Commitment', '/commitments/new', hasRight(me, 'Commitments', 'Create')],
    ['Escalation', '/escalations/new', hasRight(me, 'OtherOperations', 'Create')],
    ['Note', '/notes', true],
    ['Product', '/products/new', hasRight(me, 'Products', 'Create')]
  ] as const).filter(([, , may]) => may).map(([label, to]) => ({ id: to, label, onSelect: () => void navigate(to) }));
  const items: FooterStatusItem[] = [
    { id: 'new', icon: Plus, label: '+ New', summary: 'Create a record', actions: create },
    { id: 'search', icon: Search, label: 'Search', summary: 'Search clients, tickets, environments and pages (Ctrl+K or /)', onActivate: openPalette },
    ...(canNotify ? [{
      id: 'notifications', icon: Bell, label: 'Notifications', value: unread.isSuccess ? String(count) : '?',
      tone: count > 0 ? 'warning' as const : 'neutral' as const,
      summary: count > 0 ? `${count} unread` : 'No unread notifications',
      onActivate: () => setBell(o => !o)
    }] : []),
    { id: 'whats-new', icon: Sparkles, label: "What's new", value: seen !== version ? 'new' : undefined, summary: `Changes in version ${version}`, end: true,
      onActivate: () => { setWhatsNew(true); setSeen(version); try { localStorage.setItem(SEEN, version); } catch { /* private browsing */ } } }
  ];

  return <>
    <FooterStatusBar items={items} label="TIO Operations Hub footer" />
    {bell && <FooterNotifications onClose={closeBell} />}
    {palette && <Suspense fallback={null}><LegacyScope><SearchPalette onClose={() => closePalette(back)} onNavigate={() => closePalette(toPage)} /></LegacyScope></Suspense>}
    {whatsNew && <Suspense fallback={null}><LegacyScope><WhatsNewDialog version={version} onClose={() => { setWhatsNew(false); requestAnimationFrame(() => document.querySelector<HTMLElement>(`footer button[aria-label^="What's new"]`)?.focus()); }} /></LegacyScope></Suspense>}
  </>;
}
