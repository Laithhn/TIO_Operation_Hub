import { Fragment, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import { ChevronDown, Search, X } from 'lucide-react';
import { cn } from '@vitip/web-framework/lib';
import { CONFIG_HOME, configAt, configTree, searchConfig, searchWords, type ConfigCategoryId } from '../configRegistry';
import { useMe } from '../hooks';

const STORE = 'tiohub.config-nav';
const readOpen = (): ConfigCategoryId[] => { try { return JSON.parse(sessionStorage.getItem(STORE) ?? '[]'); } catch { return []; } };

// The section rail's own row styles (framework widgets/SectionRail), so the tree reads as part of the rail.
const FOCUS_RING = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--top-nav-active-indicator)]';
const ROW = cn('relative flex min-h-9 w-full items-center gap-2 px-4 py-1.5 text-start text-sm transition-colors duration-150', FOCUS_RING);
const ACTIVE_ROW = cn('bg-white/10 font-semibold text-[var(--top-nav-fg)]',
  'before:absolute before:inset-y-0 before:start-0 before:w-1 before:bg-[var(--top-nav-active-indicator)]');
const IDLE_ROW = 'text-[var(--top-nav-fg)] hover:bg-white/5';
const DIM = 'text-[var(--top-nav-fg-dim)]';

/** Marks every occurrence of the search words in a text. A page found by its description shows that line too. */
function Highlight({ text, words }: { text: string; words: string[] }): ReactNode {
  if (!words.length) return text;
  const parts = text.split(new RegExp(`(${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi'));
  return parts.map((p, i) => i % 2 ? <mark key={i} className="bg-[var(--top-nav-active-indicator)]/30 text-inherit">{p}</mark> : <Fragment key={i}>{p}</Fragment>);
}

/**
 * Administration → Configuration in the section rail (A105, kept by A128): a search over every configuration page, then the overview
 * and one collapsible group per category (from the configuration registry). One group is open at a time, so the tree stays short:
 * opening a page opens its group and closes the others, and opening a group closes the one before. The open group is kept for the
 * browser session. The current category and page are named above the tree. While a search is typed the groups give way to the results;
 * clearing it shows the groups exactly as they were. Drawn in the framework rail's top slot on the configuration pages only.
 */
export function ConfigRail() {
  const me = useMe().data;
  const loc = useLocation();
  const nav = useNavigate();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const groups = useMemo(() => configTree(me), [me]);
  const current = configAt(loc.pathname).category?.id;
  const [open, setOpen] = useState<ConfigCategoryId[]>(() => current ? [current] : readOpen().slice(-1));
  const [q, setQ] = useState('');
  const words = searchWords(q);
  const hits = useMemo(() => searchConfig(groups, q), [groups, q]);
  const hitCount = hits.reduce((n, g) => n + g.pages.length, 0);

  // Opening a page (link, bookmark, refresh, back or forward) opens its group and closes the others.
  useEffect(() => { if (current) setOpen([current]); }, [current, loc.pathname]);
  useEffect(() => { try { sessionStorage.setItem(STORE, JSON.stringify(open)); } catch { /* storage blocked */ } }, [open]);

  const toggle = (c: ConfigCategoryId) => setOpen(o => o.includes(c) ? [] : [c]);
  const here = configAt(loc.pathname);
  const clear = () => { setQ(''); input.current?.focus(); };
  const leaf = (to: string, label: ReactNode, end = false, title?: string, indent = true) => (
    <NavLink to={to} end={end} title={title} className={({ isActive }) => cn(ROW, 'cfg-leaf', indent && 'ps-10', isActive ? ACTIVE_ROW : IDLE_ROW)}>
      <span className="min-w-0 break-words">{label}</span>
    </NavLink>
  );

  if (!groups.length) return null;
  return (
    <div className="cfg-nav flex max-h-[55vh] flex-col border-b border-[var(--top-nav-floating-border)] pb-1" aria-label="Configuration" role="navigation">
      <div className="px-3 pt-3 pb-1 text-xs font-semibold uppercase tracking-wider text-[var(--top-nav-fg-dim)]">Configuration</div>
      <div className="relative px-3 pb-2" role="search">
        <Search aria-hidden="true" className={cn('pointer-events-none absolute start-6 top-1/2 size-4 -translate-y-[calc(50%+4px)]', DIM)} />
        <input ref={input} type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Search configuration…"
          aria-label="Search configuration" aria-controls={`${id}-results`} autoComplete="off" spellCheck={false}
          className="h-9 w-full border border-[var(--top-nav-floating-border)] bg-transparent pe-8 ps-9 text-sm text-[var(--top-nav-fg)] placeholder:text-[var(--top-nav-fg-dim)] focus-visible:border-[var(--top-nav-active-indicator)] focus-visible:outline-none"
          onKeyDown={e => {
            if (e.key === 'Escape' && q) { e.preventDefault(); e.stopPropagation(); setQ(''); }
            else if (e.key === 'Enter' && words.length && hits[0]) { e.preventDefault(); setQ(''); nav(hits[0].pages[0].route); }
          }} />
        {q && <button type="button" onClick={clear} aria-label="Clear configuration search" title="Clear search"
          className={cn('absolute end-4 top-1/2 grid size-7 -translate-y-[calc(50%+4px)] place-items-center', DIM, 'hover:text-[var(--top-nav-fg)]', FOCUS_RING)}><X className="size-4" /></button>}
      </div>
      {!words.length && here.category && <p className={cn('cfg-where px-4 pb-1 text-xs', DIM)} aria-label="Current configuration page"><span>{here.category.name}</span>{here.page && <> › <b className="font-semibold text-[var(--top-nav-fg)]">{here.page.name}</b></>}</p>}
      <div className="sr-only" aria-live="polite">{words.length ? `${hitCount} configuration ${hitCount === 1 ? 'page' : 'pages'} found` : ''}</div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {words.length ? (
          <div id={`${id}-results`} className="cfg-results" aria-label="Configuration search results" role="group">
            {hits.length === 0 && <p className={cn('cfg-empty px-4 py-1 text-xs', DIM)}>No configuration page matches “{q.trim()}”.</p>}
            {hits.map(g => (
              <div key={g.id} className="cfg-result-group">
                <div className={cn('cfg-result-cat px-4 pt-1 text-xs', DIM)} aria-hidden="true">{g.name}</div>
                {g.pages.map(p => (
                  <div key={p.id} onClick={() => setQ('')}>
                    {leaf(p.route, <><Highlight text={p.name} words={words} />{!words.every(w => p.name.toLowerCase().includes(w)) &&
                      <span className={cn('cfg-result-desc block truncate text-xs font-normal', DIM)}><Highlight text={p.description} words={words} /></span>}</>, true, `${g.name} › ${p.name}: ${p.description}`, false)}
                  </div>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div id={`${id}-results`} className="cfg-tree">
            {leaf(CONFIG_HOME, 'Overview', true, undefined, false)}
            {groups.map(g => {
              const isOpen = open.includes(g.id);
              return (
                <div key={g.id} className={cn('cfg-cat-node', g.id === current && 'current')}>
                  <button type="button" className={cn(ROW, IDLE_ROW, 'cfg-cat', g.id === current && 'text-[var(--top-nav-active-indicator)]')}
                    aria-expanded={isOpen} aria-controls={`${id}-${g.id}`} onClick={() => toggle(g.id)}>
                    <ChevronDown aria-hidden="true" className={cn('size-4 shrink-0 transition-transform duration-150', DIM, !isOpen && '-rotate-90 rtl:rotate-90')} />
                    <span className="min-w-0 flex-1 break-words">{g.name}</span>
                  </button>
                  {isOpen && (
                    <div id={`${id}-${g.id}`} className="cfg-cat-items" role="group" aria-label={g.name}>
                      {g.pages.map(p => <Fragment key={p.id}>{leaf(p.route, p.name, true)}</Fragment>)}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
