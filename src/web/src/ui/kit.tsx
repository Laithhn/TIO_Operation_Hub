import { useQueryClient } from '@tanstack/react-query';
import { cloneElement, createContext, Fragment, isValidElement, lazy, Suspense, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type InputHTMLAttributes, type ReactElement, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { ApiError, type UserRef } from '../api';
import { useMe, useReference } from '../hooks';
import { fmtDateTime, label, splitTitle } from '../format';
import { canDeletePath, canExport } from '../rights';
import { createPortal } from 'react-dom';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Columns3, Download, ListFilter, ListFilterPlus } from 'lucide-react';
import { Button } from '@vitip/web-framework/ui';
import { activeCriteriaCount, DEFAULT_OPERATOR, isCriterionIncomplete, rowMatches, TEXT_FILTER_OPERATORS, type TextFilterOperator } from './tableFilter';
// VITIP.ONE migration M3: the kit's primitives are drawn with framework components (src/shared/ui); their APIs are unchanged.
import { ToneBadge } from '../shared/ui/badge';
import { ModalDialog } from '../shared/ui/dialog';
import { CheckField, FormRow, SelectField, TextField } from '../shared/ui/fields';
import { PageControls } from '../shared/ui/pager';
import { StateBox, type EmptyKind } from '../shared/ui/stateMessage';
import { TabRow } from '../shared/ui/tabs';
import { notify } from '../shared/ui/toast';
import { ActionMenu, RowActionMenu } from '../shared/ui/menus';
import { ToolbarPopover } from '../shared/ui/toolbarPopover';
import { controlClass } from '../shared/ui/fields';

// ---------- page structure ----------

/** The current header section (Shell provides it). UX-001: phones show it above the page title, where it is never cut. */
export const SectionContext = createContext<string | undefined>(undefined);

/** The section line of a page title (shown on phones only); PageHead has it, pages with their own toolbar place it themselves. */
export function SectionLabel() {
  const section = useContext(SectionContext);
  return section ? <div className="page-section"><span className="sr">Section: </span>{section}</div> : null;
}

/** The page's main toolbar (VtWebGuiFramework MainToolbar): rendered into the frame's #viMainToolbar slot when present. */
export function PageHead({ title, sub, crumbs, actions }: { title: ReactNode; sub?: ReactNode; crumbs?: { to?: string; label: string }[]; actions?: ReactNode }) {
  useEffect(() => { if (typeof title === 'string') document.title = `${title} · TIO Operations Hub`; }, [title]);
  const slot = typeof document !== 'undefined' ? document.getElementById('viMainToolbar') : null;
  const head = (
    <div className="page-head">
      <SectionLabel />
      {crumbs && crumbs.length > 0 && (
        <nav className="crumbs" aria-label="Breadcrumb">
          {crumbs.map((c, i) => (
            <span key={i} style={{ display: 'contents' }}>
              {i > 0 && <span aria-hidden="true">›</span>}
              {c.to ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div style={{ minWidth: 0 }}>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </div>
  );
  return slot ? createPortal(head, slot) : head;
}

export function Panel({ title, actions, children, pad = true, id }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; pad?: boolean; id?: string }) {
  return (
    <section className="panel" id={id}>
      {(title || actions) && <div className="panel-head">{title && <h2>{title}</h2>}{actions && <div className="actions">{actions}</div>}</div>}
      {pad ? <div className="panel-body">{children}</div> : children}
    </section>
  );
}

/** A105: long text shows a few lines with "Show more"; short text shows in full. */
export function ExpandableText({ text, lines = 3 }: { text: string; lines?: 2 | 3 }) {
  const [open, setOpen] = useState(false);
  const long = text.length > (lines === 2 ? 160 : 260) || text.split(/\r?\n/).length > lines;
  return (
    <div className="expandable-text">
      <p className={!open && long ? `clamp-${lines}` : undefined} style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{text}</p>
      {long && <Button variant="link" size="sm" className="h-auto p-0" type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}>{open ? 'Show less' : 'Show more'}</Button>}
    </div>
  );
}

/**
 * A105: the sections of a long record page as a row of links with counts ("Versions 4"). A link scrolls to its section and keeps the page
 * otherwise as it is, so every section stays where tests, bookmarks and habits expect it.
 */
export function SectionNav({ items, label = 'Sections of this page' }: { items: { id: string; label: ReactNode; count?: number; hidden?: boolean }[]; label?: string }) {
  const shown = items.filter(i => !i.hidden);
  if (shown.length < 2) return null;
  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    el.querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1');
    el.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };
  return (
    <nav className="section-nav" aria-label={label}>
      {shown.map(i => <a key={i.id} href={`#${i.id}`} onClick={e => go(e, i.id)}>{i.label}{i.count !== undefined && <span className="section-nav-count">{i.count}</span>}</a>)}
    </nav>
  );
}

/** A105: a long description as a short title (a link when `to` is given) and a two-line preview; the full text is in the tooltip. */
export function TitledText({ text, to }: { text: string; to?: string }) {
  const { title, rest } = splitTitle(text);
  return (
    <div className="titled-text" title={rest ? text : undefined}>
      {to ? <Link to={to}>{title}</Link> : <b>{title}</b>}
      {rest && <div className="hint clamp-2">{rest}</div>}
    </div>
  );
}

// ---------- states (UX-02: Unknown, No records entered, No matching records, Access restricted are distinct) ----------

export type { EmptyKind };

export function StateMessage({ kind, children }: { kind: EmptyKind | 'error' | 'loading'; children?: ReactNode }) {
  return <StateBox kind={kind}>{children}</StateBox>;
}

export function Unknown({ children }: { children?: ReactNode }) {
  return <span className="muted" title="Not yet recorded — unknown is not zero">{children ?? 'Unknown'}</span>;
}

export function QueryState({ q, children }: { q: { isLoading: boolean; error: unknown }; children: ReactNode }) {
  if (q.isLoading) return <StateMessage kind="loading" />;
  if (q.error) return <ErrorBox error={q.error} />;
  return <>{children}</>;
}

/**
 * UX-005: the next step after an access denial. Rights belong to roles; roles and client/team scopes belong to accounts. Both are changed
 * under Administration by a user with the Administration right (Security/UserContext.RequireAdministrator). The text names no person
 * and no record, so it discloses nothing the reader may not see.
 */
export const ACCESS_HELP = {
  right: 'Rights come with your role; a user with the Administration right can change the role under Administration › Roles.',
  role: 'A user with the Administration right can give your account a role under Administration › Users.',
  scope: 'Client and team scopes are set per account under Administration › Users by a user with the Administration right.'
} as const;

/** An access denial: what is needed, then where it is granted (ACCESS_HELP). */
export function Restricted({ need, help = 'right', children }: { need: ReactNode; help?: keyof typeof ACCESS_HELP; children?: ReactNode }) {
  return <StateMessage kind="restricted"><span>{need} <span className="access-help">{ACCESS_HELP[help]}</span>{children}</span></StateMessage>;
}

/** Retries the failed queries on the screen (the request that produced this message among them). */
function RetryButton() {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const retry = async () => { setBusy(true); try { await qc.refetchQueries({ type: 'active', predicate: q => q.state.status === 'error' }); } finally { setBusy(false); } };
  return <Button variant="link" size="sm" className="h-auto p-0" type="button" onClick={retry} disabled={busy}>{busy ? 'Trying again…' : 'Try again'}</Button>;
}

export function ErrorBox({ error }: { error: unknown }) {
  if (error instanceof ApiError) {
    if (error.status === 404) return <StateMessage kind="restricted">Not found, or you do not have access to it. Check the address, or open the record from its list.</StateMessage>;
    if (error.status === 403) return <Restricted need={error.detail ?? 'Access restricted.'} />;
    // UX-005: a server failure says what to do next; the trace ID lets the administrator find the request in the server log.
    return <StateMessage kind="error"><span>{error.summary} <RetryButton />{error.traceId && <span className="muted error-trace"> If it fails again, give the hub administrator the trace ID <span className="mono">{error.traceId}</span>.</span>}</span></StateMessage>;
  }
  return <StateMessage kind="error"><span>The request failed. Check your connection. <RetryButton /></span></StateMessage>;
}

/** Form-level error summary; field messages appear beside each input. */
export function FormError({ error, fields }: { error: ApiError | null; fields?: string[] }) {
  if (!error) return null;
  if (error.isConflict)
    return <div className="notice bad" role="alert"><b>{error.title}</b> {error.detail} Your entries are kept below. Use <i>Reload latest</i> to review the current version.</div>;
  const keys = Object.keys(error.errors);
  // Messages for fields this form does not show (business gates such as "owner required") are listed here.
  const other = fields ? keys.filter(k => !fields.some(f => f.toLowerCase() === k.toLowerCase())) : [];
  return (
    <div className="notice bad" role="alert"><b>{error.title}</b>{keys.length > other.length ? ' Check the highlighted fields.' : !keys.length && error.detail ? ` ${error.detail}` : ''}
      {other.length > 0 && <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{other.map(k => <li key={k}>{error.errors[k][0]}</li>)}</ul>}
    </div>
  );
}

// ---------- badges ----------

/** Status text on the VITIP.ONE Badge, coloured by tone (M3). */
export function Badge({ tone = 'neutral', children }: { tone?: 'good' | 'warn' | 'bad' | 'info' | 'neutral'; children: ReactNode }) {
  return <ToneBadge tone={tone}>{children}</ToneBadge>;
}

const STATUS_TONE: Record<string, 'good' | 'warn' | 'bad' | 'info' | 'neutral'> = {
  New: 'info', Triaged: 'info', Opened: 'info', Reopened: 'info', InProgress: 'warn', WaitingForCustomer: 'warn', PendingValidation: 'warn', Closed: 'good', Cancelled: 'neutral',
  Open: 'info', Completed: 'good', Healthy: 'good', Degraded: 'warn', Unavailable: 'bad', Unknown: 'neutral',
  Critical: 'bad', High: 'warn', Normal: 'neutral', Low: 'neutral', Active: 'good', Opportunity: 'info', Archived: 'neutral',
  Planned: 'info', OnHold: 'warn', Retired: 'neutral', PendingAcknowledgment: 'warn', CompletedByException: 'warn', Resolved: 'good',
  Current: 'good', Stale: 'bad', NotYetReviewed: 'neutral', NoPolicy: 'warn', NotApplicable: 'neutral',
  Met: 'good', Breached: 'bad', Pending: 'info', NotMeasurable: 'warn'
};
export function StatusBadge({ value, displayLabel, enumName }: { value?: string | null; displayLabel?: string; enumName?: 'CaseStatus' | 'Condition' }) {
  const labels = useReference().data?.enumLabels;
  if (!value) return <Unknown />;
  const workflowLabel = enumName ? labels?.[enumName]?.[value] : undefined;
  return <Badge tone={STATUS_TONE[value] ?? 'neutral'}>{displayLabel ?? workflowLabel ?? label(value)}</Badge>;
}

export type FreshnessT = { state: string; lastReviewedAt?: string | null; dueAt?: string | null; rule: string };
export function FreshnessBadge({ f }: { f?: FreshnessT | null }) {
  if (!f) return <Unknown />;
  const text = f.state === 'Stale' ? 'Stale' : f.state === 'Current' ? 'Current' : f.state === 'NoPolicy' ? 'No review policy' : f.state === 'NotYetReviewed' ? 'Not yet reviewed' : 'Not applicable';
  const tip = `${f.rule}${f.lastReviewedAt ? ` · last ${fmtDateTime(f.lastReviewedAt)}` : ''}${f.dueAt ? ` · due ${fmtDateTime(f.dueAt)}` : ''}`;
  return <span title={tip}><StatusBadge value={f.state} /> <span className="sr">{text}</span></span>;
}

export type ConditionT = { reported: string; observedAt?: string | null; needsVerification: boolean; display: string };
export function ConditionBadge({ c }: { c?: ConditionT | null }) {
  if (!c || !c.observedAt) return <StatusBadge value="Unknown" enumName="Condition" />;
  return (
    <span title={`Manually reported ${fmtDateTime(c.observedAt)} — not live monitoring`} style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
      <StatusBadge value={c.reported} enumName="Condition" />
      {c.needsVerification && <Badge tone="warn">Needs verification</Badge>}
    </span>
  );
}

export function Person({ u, gap = 'Unassigned' }: { u?: UserRef | null; gap?: string }) {
  if (!u) return <span className="muted">{gap}</span>;
  return <span>{u.name}{!u.isActive && <> <Badge tone="bad">Deactivated</Badge></>}</span>;
}

// ---------- menus (ease of use: fewer buttons in a row) ----------

export type MenuItem = { label: ReactNode; to?: string; onClick?: () => void; danger?: boolean; hidden?: boolean; ariaLabel?: string };

/** A button that opens a short list of actions, on the VITIP.ONE DropdownMenu (M3). Keyboard: Enter/Space opens, arrows move, Escape closes. */
export function Menu(props: { label: ReactNode; items: MenuItem[]; primary?: boolean; align?: 'left' | 'right'; title?: string }) {
  return <ActionMenu {...props} />;
}

/** Groups related form fields under a small heading. */
export function FormSection({ title, children, hint }: { title: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <fieldset className="form-section">
      <legend>{title}</legend>
      {hint && <p className="hint" style={{ margin: '-2px 0 8px' }}>{hint}</p>}
      <div className="form-grid">{children}</div>
    </fieldset>
  );
}

/** A quantity with its unit on one line (for example CPU 8 vCPU). Empty = unknown. */
export function QuantityInput({ label: text, value, onChange, unit, onUnit, units, error }: {
  label: string; value: string; onChange: (v: string) => void; unit: string; onUnit: (v: string) => void; units: Option[]; error?: string;
}) {
  return (
    <Field label={text} error={error}>
      {(id, d) => (
        <div className="qty">
          <input id={id} className="input" type="number" min="0" step="any" value={value} onChange={e => onChange(e.target.value)} aria-describedby={d} aria-invalid={!!error} aria-label={`${text} quantity`} placeholder="Unknown" />
          <select className="input" value={unit} onChange={e => onUnit(e.target.value)} aria-label={`${text} unit`}>
            <option value="">Unit</option>{units.map(u => <option key={u.value} value={u.value}>{u.label}</option>)}
          </select>
        </div>
      )}
    </Field>
  );
}

// ---------- data table (framework toolbar and cards above a semantic table) ----------

export type Column<T> = {
  key: string; header: ReactNode; render: (row: T) => ReactNode; sort?: string; className?: string; filter?: ReactNode;
  /** Phones (GUI-06): "primary" columns stay in the row, the others move into the row's details. Without any priority in a table, the first
   *  two named columns, a Status column and the unnamed action columns are primary. */
  priority?: 'primary' | 'secondary';
  /** Caps the column (for example "18rem"); long text wraps inside it instead of widening the table (GUI-11). */
  maxWidth?: string;
  /** Offered under Columns, but not shown until a person adds it. */
  defaultHidden?: boolean;
};

/** Plain text of a rendered cell (for client-side filter, sort and CSV export). */
export function nodeText(n: ReactNode): string {
  if (n === null || n === undefined || typeof n === 'boolean') return '';
  if (typeof n === 'string' || typeof n === 'number') return String(n);
  if (Array.isArray(n)) return n.map(nodeText).filter(Boolean).join(' ');
  if (isValidElement(n)) {
    const p = n.props as { children?: ReactNode; value?: unknown; u?: { name?: string } | null; gap?: string; label?: unknown; 'aria-label'?: string; 'data-text'?: string };
    if (typeof p['data-text'] === 'string') return p['data-text'];
    // A71: a component can say what its plain text is (ClientDisplay: alias and name), since its rendered output is not visible here.
    const own = (n.type as { plainText?: (props: unknown) => string }).plainText;
    if (typeof own === 'function') return own(p);
    if (p.children !== undefined) return nodeText(p.children);
    if (typeof p.value === 'string') return label(p.value);
    if (p.u !== undefined) return p.u?.name ?? p.gap ?? '';
    if (typeof p.label === 'string') return p.label;
    return '';
  }
  return '';
}

function downloadCsv(name: string, header: string[], rows: string[][]) {
  const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  const csv = '﻿' + [header, ...rows].map(r => r.map(esc).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'table'}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const headerText = <T,>(c: Column<T>) => nodeText(c.header).trim();

/** The columns that stay in the row on phones (GUI-06). */
function primaryKeys<T>(columns: Column<T>[]): Set<string> {
  if (columns.some(c => c.priority)) return new Set(columns.filter(c => c.priority === 'primary' || (!c.priority && !headerText(c))).map(c => c.key));
  const named = columns.filter(c => headerText(c));
  return new Set([...named.slice(0, 2), ...named.filter(c => /^status$/i.test(headerText(c))), ...columns.filter(c => !headerText(c))].map(c => c.key));
}

/** Phones (up to 600 px, as the table styles): only there are the secondary columns folded into row details. */
function usePhone() {
  const query = '(max-width: 600px)';
  const [on, setOn] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const h = () => setOn(m.matches);
    h();
    m.addEventListener('change', h);
    return () => m.removeEventListener('change', h);
  }, []);
  return on;
}

/** Horizontal overflow of the table: an edge shadow shows it, and the scroll area takes keyboard focus only when there is something to scroll. */
function useOverflow<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [over, setOver] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOver(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  });
  return [ref, over] as const;
}

/**
 * The hub's table. Owner request (20 Oct 2026): every table can be filtered, sorted, paged and exported. Lists paged by the server keep
 * their server-side sort and filters (and export the rows on the page); every other table filters, sorts and pages in the browser.
 *
 * The framework toolbar above the table carries the controls (row search, the Filter card with the column filters, the column chooser,
 * export). The rows are a native table (GUI-05): screen readers announce rows, column headers and cells, a sortable header is a button
 * with aria-sort, and sorting is announced. On phones the secondary columns move into a details row under each record (GUI-06).
 */
export function DataTable<T>({ columns, rows, rowKey, loading, error, empty = 'none', sort, onSort, caption, tools = true, exportName, pageSize: initialSize = 25, tableClassName, tableWrapClassName, columnsKey, selectable, search, totalCount, columnFilters: offerColumnFilters = true, details, fit, emptyMessage }: {
  columns: Column<T>[]; rows?: T[]; rowKey: (r: T) => string | number; loading?: boolean; error?: unknown; empty?: EmptyKind;
  sort?: string; onSort?: (s: string) => void; caption?: string; tools?: boolean; exportName?: string; pageSize?: number; tableClassName?: string; tableWrapClassName?: string;
  /** Remembers this person's column choice in this browser under this name. */
  columnsKey?: string;
  /** Rows can be ticked for an action on several at once. On by default wherever the table has its toolbar. */
  selectable?: boolean;
  /** A102: the toolbar's search covers the whole list on the server, in place of the filter for the rows on this page. */
  search?: { value: string; onChange: (v: string) => void; label: string; placeholder?: string };
  /** A server list's number of matching records over all its pages. */
  totalCount?: number;
  /** False leaves out the Filter card, where the page has filters of its own. */
  columnFilters?: boolean;
  /** A102: secondary information of a record, shown when its row is expanded. */
  details?: (r: T) => ReactNode;
  /** The table takes the panel's width and wraps its text, instead of scrolling sideways. */
  fit?: boolean;
  /** A105: what an empty list says in place of the standard text, for example "No active escalations" with a View all action. */
  emptyMessage?: ReactNode;
}) {
  const nav = useNavigate();
  const me = useMe().data;
  const tableId = 'vt-table-' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const server = !!onSort;
  const [q, setQ] = useState('');
  const [columnFilters, setColumnFilters] = useState<Record<string, string>>({});
  const [filterOperators, setFilterOperators] = useState<Record<string, TextFilterOperator>>({});
  const [showFilters, setShowFilters] = useState(false);
  const [showColumns, setShowColumns] = useState(false);
  const [columnSearch, setColumnSearch] = useState('');
  const defaultColumns = () => Object.fromEntries(columns.filter(c => c.defaultHidden).map(c => [c.key, true]));
  const [hidden, setHiddenState] = useState<Record<string, boolean>>(() => {
    let saved: Record<string, boolean> = {};
    try { saved = columnsKey ? JSON.parse(localStorage.getItem(`vt-columns:${columnsKey}`) ?? '{}') : {}; } catch { /* a damaged choice falls back to the defaults */ }
    return { ...defaultColumns(), ...saved };
  });
  const setHidden = (next: Record<string, boolean> | ((h: Record<string, boolean>) => Record<string, boolean>)) => setHiddenState(h => {
    const value = typeof next === 'function' ? next(h) : next;
    try { if (columnsKey) localStorage.setItem(`vt-columns:${columnsKey}`, JSON.stringify(value)); } catch { /* private browsing: the choice lasts for this page */ }
    return value;
  });
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [announce, setAnnounce] = useState('');
  const phone = usePhone();
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [bulkDelete, setBulkDelete] = useState(false);
  // A server-sorted list reloads (and briefly replaces the table): the sort button gets the focus back afterwards.
  // It waits for the new rows: the old table is still on screen right after the click.
  const refocusSort = useRef<{ key: string; rows: unknown } | null>(null);
  useEffect(() => {
    const want = refocusSort.current;
    if (!want || loading || (server && rows === want.rows)) return;
    const b = document.querySelector<HTMLElement>(`#${tableId} [data-sort-key="${want.key}"]`);
    if (b) { b.focus(); refocusSort.current = null; }
  });
  const [scroller, overflowing] = useOverflow<HTMLDivElement>();
  const [csort, setCsort] = useState<{ key: string; desc: boolean } | null>(null);
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(initialSize);
  const textCols = columns.filter(c => headerText(c).length > 0);
  // Text of each row, computed once per render for filter, sort and export.
  const prepared = useMemo(() => (rows ?? []).map(r => ({ r, text: Object.fromEntries(columns.map(c => [c.key, nodeText(c.render(r))])) as Record<string, string> })), [rows, columns]);
  const suggestions = useMemo(() => columns.map(c => [...new Set(prepared.map(x => x.text[c.key]?.trim()).filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })).slice(0, 300)), [columns, prepared]);
  const needle = q.trim().toLowerCase();
  // Columns with a page-supplied filter (c.filter) are filtered by the page; the text filters are filtered here.
  const textFilterKeys = columns.filter(c => !c.filter).map(c => c.key);
  const criteria = { values: columnFilters, operators: filterOperators };
  const activeFilters = activeCriteriaCount(textFilterKeys, criteria);
  const filtered = prepared.filter(x => (!needle || Object.values(x.text).some(t => t.toLowerCase().includes(needle))) && rowMatches(x.text, textFilterKeys, criteria));
  const localSort = server ? csort && !columns.find(c => c.key === csort.key)?.sort ? csort : null : csort;
  const sorted = localSort ? [...filtered].sort((x, y) => {
    const a = x.text[localSort.key] ?? '', b = y.text[localSort.key] ?? '';
    const na = Number(a.replace(/[^\d.-]/g, '')), nb = Number(b.replace(/[^\d.-]/g, ''));
    const cmp = a !== '' && b !== '' && !isNaN(na) && !isNaN(nb) && /^\s*-?[\d.,]+/.test(a) && /^\s*-?[\d.,]+/.test(b)
      ? na - nb : a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
    return localSort.desc ? -cmp : cmp;
  }) : filtered;
  const pages = server ? 1 : Math.max(1, Math.ceil(sorted.length / size));
  const cur = Math.min(page, pages);
  const shown = server ? sorted : sorted.slice((cur - 1) * size, cur * size);
  useEffect(() => { setPage(1); }, [needle, rows]);
  const exportRows = (list = sorted) => downloadCsv(exportName ?? caption ?? document.title.split(' · ')[0] ?? 'table', textCols.map(c => headerText(c)),
    list.map(x => textCols.map(c => x.text[c.key] ?? '')));
  const canSelect = (selectable ?? tools) && !phone;
  const selected = canSelect ? sorted.filter(x => ticked[String(rowKey(x.r))]) : [];
  const allShownTicked = shown.length > 0 && shown.every(x => ticked[String(rowKey(x.r))]);
  const someShownTicked = shown.some(x => ticked[String(rowKey(x.r))]);
  const setShownTicked = (on: boolean) => setTicked(t => { const next = { ...t }; for (const x of shown) { const k = String(rowKey(x.r)); if (on) next[k] = true; else delete next[k]; } return next; });
  // A row can be deleted here if it offers Delete itself: the same rule, right and record.
  const deletable = selected.map(x => { for (const c of columns) { const d = findDeleteAction(c.render(x.r)); if (d && canDeletePath(me, d.path)) return d; } return null; }).filter((d): d is DeleteTarget => !!d);
  const visibleCols = columns.filter(c => !hidden[c.key]);
  const primary = useMemo(() => primaryKeys(columns), [columns]);
  const secondaryCols = visibleCols.filter(c => !primary.has(c.key));
  const hasDetails = !!details || (phone && secondaryCols.length > 0);
  const lastVisible = visibleCols.filter(c => headerText(c)).length <= 1;

  // Sorting: server-sorted lists send their sort key; every other column sorts in the browser.
  const sortState = (c: Column<T>) => {
    const serverActive = server && !!c.sort && sort?.replace('-', '') === c.sort;
    const desc = serverActive ? !!sort?.startsWith('-') : !!csort?.desc;
    const active = serverActive || (csort?.key === c.key && !serverActive);
    const sortable = headerText(c).length > 0 && (server ? (!!c.sort || (rows?.length ?? 0) > 1) : (rows?.length ?? 0) > 1);
    return { serverActive, desc, active, sortable };
  };
  const toggleSort = (c: Column<T>) => {
    const s = sortState(c);
    const desc = s.active ? !s.desc : false;
    if (server && c.sort) onSort!(desc ? `-${c.sort}` : c.sort!);
    else setCsort({ key: c.key, desc });
    setAnnounce(`Sorted by ${headerText(c)}, ${desc ? 'descending' : 'ascending'}.`);
    if (document.activeElement?.closest(`#${tableId}`)) refocusSort.current = { key: c.key, rows };
  };

  // Ease of use: a click anywhere on a row opens its record: the row's first link, passing over a client link in a column of its own, because
  // that row is about something else (a ticket, a commitment). A list of clients has no other link, so it still opens the client. Links, buttons and fields keep their own behaviour.
  const openRow = (event: React.MouseEvent<HTMLTableRowElement>) => {
    const t = event.target as HTMLElement;
    if (t.closest('a,button,[role="button"],input,select,textarea,label,summary,details') || window.getSelection()?.toString()) return;
    const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('a[href]')];
    const a = links.find(l => !l.closest('.client-display')) ?? links[0];
    if (!a) return;
    const href = a.getAttribute('href')!;
    if (event.ctrlKey || event.metaKey || event.button === 1) window.open(href, '_blank', 'noopener');
    else if (href.startsWith('/')) nav(href); else a.click();
  };

  const hasRows = !loading && !error && (rows?.length ?? 0) > 0;
  // Once the table has shown rows its toolbar stays, also while a filter reloads the list or matches nothing: the open Filter
  // card hangs from the toolbar's button and would otherwise lose its place (it jumped to the top-left corner).
  const hadRows = useRef(false);
  if (hasRows) hadRows.current = true;
  const showTools = tools && !error && (hasRows || hadRows.current || !!search);
  const total = rows?.length ?? 0;
  const clearFilters = () => { setColumnFilters({}); setFilterOperators({}); };
  // Unnamed columns hold the row actions: they stay at the right edge while the table scrolls sideways (GUI-11). UX-002: the first named
  // column identifies the record and stays at the left edge, so a row scrolled sideways on a tablet still says which record it is.
  const identityKey = visibleCols.find(c => headerText(c))?.key;
  const cellClass = (c: Column<T>) => [c.className, primary.has(c.key) ? undefined : 'col-secondary', headerText(c) ? undefined : 'col-actions', c.key === identityKey ? 'col-identity' : undefined].filter(Boolean).join(' ') || undefined;
  // On the cell's content: browsers ignore max-width on the cells of an auto-layout table.
  const cellStyle = (c: Column<T>) => (c.maxWidth ? { maxWidth: c.maxWidth } : undefined);
  const columnMatches = columns.filter(c => (headerText(c) || c.key).toLowerCase().includes(columnSearch.trim().toLowerCase()) && headerText(c));
  const colSpan = visibleCols.length + (hasDetails ? 1 : 0) + (canSelect ? 1 : 0);
  return (
    <div className={`panel vt-table${tableWrapClassName ? ` ${tableWrapClassName}` : ''}${tableClassName ? ` ${tableClassName}` : ''}`}
      role="region" aria-label={caption ?? 'Table'} data-vt-table={tableId}>
      {showTools && (
        <div className="vt-table-toolbar flex flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            {search ? <input className={`${controlClass()} table-search table-search-all h-8 w-56 max-w-full`} type="search" value={search.value} onChange={e => search.onChange(e.target.value)} placeholder={search.placeholder ?? search.label} aria-label={search.label} />
              : <><input className={`${controlClass()} table-search h-8 w-56 max-w-full`} type="search" value={q} onChange={e => setQ(e.target.value)} placeholder={server ? 'Filter this page…' : 'Filter rows…'}
                aria-label={server ? 'Filter rows on this page only' : 'Filter rows'} aria-describedby={server ? `${tableId}-scope` : undefined} />
                {server && <span id={`${tableId}-scope`} className="sr-only">Only the rows loaded on this page are filtered; other pages are not searched.</span>}</>}
            <span className="muted table-count" aria-live="polite">{loading ? 'Loading…' : search && totalCount !== undefined && !activeFilters ? <>{totalCount} {search.value.trim() ? (totalCount === 1 ? 'match' : 'matches') : (totalCount === 1 ? 'row' : 'rows')}</> : <>{needle || activeFilters ? `${sorted.length} of ${total}` : `${total}`} row{total === 1 ? '' : 's'}{server && (needle || activeFilters) ? ' on this page' : ''}</>}</span>
          </div>
          {/* M3: VITIP.ONE buttons and popovers in place of the VtWebGuiFramework toolbar and cards; the panels' content is unchanged. */}
          <div className="flex flex-wrap items-center gap-1">
            {offerColumnFilters && (
              <ToolbarPopover open={showFilters} onOpenChange={o => { setShowFilters(o); if (o) setShowColumns(false); }} width={500} label={`${caption ?? 'Table'} filters`}
                trigger={<Button variant="ghost" size="sm">{activeFilters ? <ListFilterPlus /> : <ListFilter />}{activeFilters ? `Filter (${activeFilters})` : 'Filter'}</Button>}
                actions={close => <><Button variant="secondary" size="sm" onClick={clearFilters}>Clear</Button><Button size="sm" onClick={close}>Close</Button></>}>
              <div className="vt-filter-card">
                {server && <p className="hint">Text conditions filter the rows on this page only. A list or search of its own, such as Status or a search field, covers the whole list.</p>}
                {columns.filter(c => !!c.filter || headerText(c).length > 0).map(c => {
                  const headerName = headerText(c) || 'column';
                  const suggestionId = `${tableId}-filter-${c.key}`;
                  const columnSuggestions = suggestions[columns.indexOf(c)] ?? [];
                  const op = filterOperators[c.key] ?? DEFAULT_OPERATOR;
                  const incomplete = !c.filter && isCriterionIncomplete(columnFilters[c.key], op);
                  return (
                    <div key={c.key} className="vt-filter-row">
                      <span className="flabel" id={`${suggestionId}-label`}>{headerName}</span>
                      {c.filter ? <div className="grid-custom-filter">{isValidElement(c.filter) && c.filter.type === 'input' ? <>
                        {cloneElement(c.filter as ReactElement<InputHTMLAttributes<HTMLInputElement>>, { list: suggestionId })}
                        <datalist id={suggestionId}>{columnSuggestions.map(value => <option key={value} value={value} />)}</datalist>
                      </> : c.filter}</div> : <div className="vt-filter-pair">
                        <select className="input grid-filter-operator" aria-label={`${headerName} filter operator`} value={op} onChange={e => setFilterOperators(f => ({ ...f, [c.key]: e.target.value as TextFilterOperator }))}>
                          {TEXT_FILTER_OPERATORS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                        {op !== 'empty' && <input className="input grid-filter-value" aria-label={`Filter value for ${headerName}`} placeholder="Enter the value" list={suggestionId}
                          value={columnFilters[c.key] ?? ''} onChange={e => setColumnFilters(f => ({ ...f, [c.key]: e.target.value }))}
                          aria-describedby={incomplete ? `${suggestionId}-incomplete` : undefined} />}
                        <datalist id={suggestionId}>{columnSuggestions.map(value => <option key={value} value={value} />)}</datalist>
                        {incomplete && <span className="hint vt-filter-incomplete" id={`${suggestionId}-incomplete`}>Not applied until a value is entered.</span>}
                      </div>}
                    </div>
                  );
                })}
              </div>
              </ToolbarPopover>
            )}
            {/* GUI-08: the hub's own column chooser (search field with a name). */}
            <ToolbarPopover open={showColumns} onOpenChange={o => { setShowColumns(o); if (o) { setShowFilters(false); setColumnSearch(''); } }} width={320} label={`${caption ?? 'Table'} columns`}
              trigger={<Button variant="ghost" size="sm"><Columns3 />Columns</Button>}
              actions={close => <><Button variant="secondary" size="sm" onClick={() => setHidden(Object.fromEntries(columns.map(c => [c.key, false])))}>Show all</Button>{columns.some(c => c.defaultHidden) && <Button variant="secondary" size="sm" onClick={() => setHidden(defaultColumns())}>Reset</Button>}<Button size="sm" onClick={close}>Close</Button></>}>
            <div className="vt-columns-card">
              <label className="field"><span className="flabel">Search columns</span>
                <input className="input" type="search" value={columnSearch} onChange={e => setColumnSearch(e.target.value)} /></label>
              <ul className="vt-columns-list" aria-label="Columns shown">
                {columnMatches.map(c => {
                  const on = !hidden[c.key];
                  return <li key={c.key}><label className="check"><input type="checkbox" checked={on} disabled={on && lastVisible} onChange={e => setHidden(h => ({ ...h, [c.key]: !e.target.checked }))} /> {headerText(c)}</label></li>;
                })}
              </ul>
              {columnMatches.length === 0 && <p className="hint">No column matches “{columnSearch.trim()}”.</p>}
            </div>
            </ToolbarPopover>
            {canExport(me) && <Button variant="ghost" size="sm" onClick={() => exportRows()}><Download />Export CSV</Button>}
          </div>
        </div>
      )}
      {selected.length > 0 && <div className="vt-bulk" role="group" aria-label={`Action on selected rows of ${caption ?? 'this table'}`}>
        <b>{selected.length} selected</b>
        {canExport(me) && <Button variant="link" size="sm" className="h-auto p-0" type="button" onClick={() => exportRows(selected)}>Export selected</Button>}
        {deletable.length > 0 && <Button variant="link" size="sm" className="h-auto p-0 text-destructive" type="button" onClick={() => setBulkDelete(true)}>Delete selected{deletable.length < selected.length ? ` (${deletable.length})` : ''}</Button>}
        <Button variant="link" size="sm" className="h-auto p-0" type="button" onClick={() => setTicked({})}>Clear selection</Button>
      </div>}
      {bulkDelete && <Suspense fallback={null}><BulkDelete items={deletable} onClose={() => setBulkDelete(false)} onDone={() => setTicked({})} /></Suspense>}
      {loading && <div className="vt-table-state"><StateMessage kind="loading" /></div>}
      {!loading && !!error && <div className="vt-table-state"><ErrorBox error={error} /></div>}
      {/* The header row stays visible above an empty table, as before; the empty-state text follows it. */}
      {!loading && !error && !!rows && (
        <div ref={scroller} className={`vt-table-scroll${overflowing ? ' is-overflowing' : ''}`}
          {...(overflowing && { tabIndex: 0, role: 'group', 'aria-label': `${caption ?? 'Table'}: scroll sideways for more columns` })}>
          <table id={tableId} className={`grid vt-grid${details ? ' has-details' : ''}${fit || details ? ' fit' : ''}`}>
            {caption && <caption className="sr">{caption}</caption>}
            <thead>
              <tr>
                {/* TIO-BUG-003: same order as the body cells: selection, then details. */}
                {canSelect && <th scope="col" className="col-select"><input type="checkbox" aria-label="Select all rows shown" checked={allShownTicked}
                  ref={el => { if (el) el.indeterminate = someShownTicked && !allShownTicked; }} onChange={e => setShownTicked(e.target.checked)} /></th>}
                {hasDetails && <th scope="col" className="col-disclose"><span className="sr">Details</span></th>}
                {visibleCols.map(c => {
                  const s = sortState(c);
                  const name = headerText(c);
                  return (
                    <th key={c.key} scope="col" className={['vt-th', cellClass(c)].filter(Boolean).join(' ')}
                      aria-sort={s.sortable && s.active ? (s.desc ? 'descending' : 'ascending') : undefined}>
                      {s.sortable
                        ? <button type="button" className="grid-sort" data-sort-key={c.key} onClick={() => toggleSort(c)}>
                          <span className="grid-heading-label">{name}</span>
                          <span className={`grid-sort-indicator${s.active ? '' : ' grid-sort-muted'}`} aria-hidden="true">{s.active && s.desc ? <ArrowDown className="size-4" /> : <ArrowUp className="size-4" />}</span>
                        </button>
                        : name ? <span className="grid-heading-label">{name}</span> : <span className="sr">Actions</span>}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {shown.map(x => {
                const key = String(rowKey(x.r));
                const open = !!expanded[key];
                const detailsId = `${tableId}-details-${key.replace(/[^\w-]/g, '_')}`;
                const identity = x.text[visibleCols.find(c => headerText(c))?.key ?? ''] || 'this row';
                return (
                  <Fragment key={key}>
                    <tr className={`vt-row${open ? ' is-open' : ''}${ticked[key] && canSelect ? ' is-selected' : ''}`} onClick={openRow}>
                      {canSelect && <td className="col-select"><input type="checkbox" aria-label={`Select ${identity}`} checked={!!ticked[key]} onChange={e => setTicked(t => { const next = { ...t }; if (e.target.checked) next[key] = true; else delete next[key]; return next; })} /></td>}
                      {hasDetails && <td className="col-disclose">
                        <button type="button" className="row-disclose" aria-expanded={open} aria-controls={open ? detailsId : undefined} aria-label={`Details for ${identity}`}
                          onClick={() => setExpanded(e => ({ ...e, [key]: !open }))}>{open ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}</button>
                      </td>}
                      {/* The hidden space keeps cell texts apart in the row's text (row search, copy and paste). */}
                      {visibleCols.map(c => <td key={c.key} className={cellClass(c)}><span className="vt-cell" data-col={c.key} style={cellStyle(c)}>{c.render(x.r)}</span><span className="sr"> </span></td>)}
                    </tr>
                    {hasDetails && open && (
                      <tr className="row-details" id={detailsId}>
                        <td colSpan={colSpan}>
                          {phone && secondaryCols.length > 0 && <dl className="row-details-list">
                            {secondaryCols.map(c => <div key={c.key}><dt>{headerText(c) || 'Actions'}</dt><dd>{c.render(x.r)}</dd></div>)}
                          </dl>}
                          {details?.(x.r)}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <div className="sr" role="status" aria-live="polite">{announce}</div>
      {!loading && !error && rows?.length === 0 && <div className="vt-table-state"><StateMessage kind={empty}>{emptyMessage}</StateMessage></div>}
      {hasRows && shown.length === 0 && <div className="vt-table-state"><StateMessage kind="nomatch" />{server && <p className="hint">Only this page was filtered. Other pages may have matching rows.</p>}</div>}
      {showTools && !server && sorted.length > Math.min(size, 25) && (
        <nav className="pager table-pager" aria-label={`${caption ?? 'Table'} pages`}>
          <span>{(cur - 1) * size + 1} – {Math.min(cur * size, sorted.length)} of {sorted.length}</span>
          <span className="right">
            <label>Rows per page: <select value={size} onChange={e => { setSize(Number(e.target.value)); setPage(1); }}>{[10, 25, 50, 100].map(n => <option key={n}>{n}</option>)}</select></label>
            <button onClick={() => setPage(cur - 1)} disabled={cur <= 1}>Prev</button>
            <span>Page {cur} of {pages}</span>
            <button onClick={() => setPage(cur + 1)} disabled={cur >= pages}>Next</button>
          </span>
        </nav>
      )}
    </div>
  );
}


/** A37: a small "Delete" action for a table row or a page, with confirmation; shown only with the Delete records right. */
export type DeleteTarget = { path: string; what: string };
const BulkDelete = lazy(() => import('./BulkDelete').then(m => ({ default: m.BulkDelete })));

/** The Delete a row offers, found in what its cell renders. */
function findDeleteAction(node: ReactNode): DeleteTarget | null {
  if (Array.isArray(node)) { for (const n of node) { const d = findDeleteAction(n); if (d) return d; } return null; }
  if (!isValidElement(node)) return null;
  const props = node.props as { path?: string; what?: string; children?: ReactNode };
  if (node.type === DeleteAction && props.path && props.what) return { path: props.path, what: props.what };
  return findDeleteAction(props.children);
}

/** A102: a row's actions behind one small button, on the VITIP.ONE DropdownMenu (M3). Hidden items are left out; with none left it shows nothing. Opening it never opens the row. */
export function RowMenu({ what, items }: { what: string; items: MenuItem[] }) {
  return <RowActionMenu what={what} items={items} />;
}

/** A37, A102: Delete sits in a small actions menu, with its confirmation; shown only with the Delete records right. On a page (`button`) it is in the More menu, with any `more` actions. */
export function DeleteAction({ path, what, onDone, button, afterTo, more = [] }: { path: string; what: string; onDone?: () => void; button?: boolean; afterTo?: string; more?: MenuItem[] }) {
  const me = useMe().data;
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const can = canDeletePath(me, path);
  if (!can && !more.some(i => !i.hidden)) return null;
  const item: MenuItem = { label: button ? 'Delete…' : 'Delete', danger: true, hidden: !can, ariaLabel: `Delete ${what}`, onClick: () => setOpen(true) };
  return (
    <>
      {button ? <Menu label="More" items={[...more, item]} /> : <RowMenu what={what} items={[item]} />}
      {open && <ConfirmDelete path={path} what={what} onClose={() => setOpen(false)} onDone={() => { onDone?.(); if (afterTo) nav(afterTo, { replace: true }); }} />}
    </>
  );
}

/** A43: record kinds that can be deleted together with everything that belongs to them. */
export const CASCADE_KINDS = ['clients', 'regions', 'environments', 'projects', 'contracts', 'assets', 'installations', 'components', 'cases', 'commitments', 'escalations', 'teams'];
type DepItem = { id: number; label: string; link?: string | null; deletePath?: string | null };
type DepGroup = { type: string; label: string; count: number; unlinked: boolean; main: boolean; items: DepItem[] };
export type DeletePreview = { label: string; total: number; delete: DepGroup[]; unlink: DepGroup[] };
export const errText = (e: unknown) => (e instanceof ApiError ? [e.detail ?? e.title, ...Object.values(e.errors ?? {}).flat()].join(' ') : (e as Error).message);

/** The dialog comes with its first use, to keep the first download small. */
const ConfirmDeleteDialog = lazy(() => import('./ConfirmDelete').then(m => ({ default: m.ConfirmDelete })));
export function ConfirmDelete(props: { path: string; what: string; onClose: () => void; onDone?: () => void }) {
  return <Suspense fallback={null}><ConfirmDeleteDialog {...props} /></Suspense>;
}


export function Pager(props: { page: number; pageSize: number; total: number; onPage: (p: number) => void; onSize: (s: number) => void }) {
  return <PageControls {...props} />;
}

// ---------- form fields ----------

type FieldProps = { label: ReactNode; required?: boolean; error?: string; hint?: ReactNode; wide?: boolean; children: (id: string, describedBy?: string) => ReactNode };
export function Field({ label: text, ...rest }: FieldProps) {
  return <FormRow label={text} {...rest} />;
}

export function TextInput({ label: l, ...rest }: {
  label: ReactNode; value: string | null | undefined; onChange: (v: string) => void; required?: boolean; error?: string; hint?: ReactNode; wide?: boolean;
  multiline?: boolean; type?: string; placeholder?: string; maxLength?: number; disabled?: boolean; list?: string;
}) {
  return <TextField label={l} {...rest} />;
}

export type Option = { value: string; label: string };
export function SelectInput({ label: l, ...rest }: {
  label: ReactNode; value: string | number | null | undefined; onChange: (v: string) => void; options: Option[]; required?: boolean; error?: string; hint?: ReactNode;
  wide?: boolean; empty?: string | null; disabled?: boolean; onAdd?: (typed: string) => void; addLabel?: string;
}) {
  return <SelectField label={l} {...rest} />;
}

export function Checkbox({ label: l, ...rest }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }) {
  return <CheckField label={l} {...rest} />;
}

export const enumOptions = (values: string[]): Option[] => values.map(v => ({ value: v, label: label(v) }));

// ---------- dialogs ----------

export function Dialog(props: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return <ModalDialog {...props} />;
}

// ---------- toasts ----------

// M3: VITIP.ONE toasts (sonner). The framework's AppProviders mounts the toaster inside the shell; the sign-in screens mount
// their own (main.tsx). The provider stays so every page and test keeps its wiring.
const ToastCtx = createContext<(text: string, bad?: boolean) => void>(notify);
export function ToastProvider({ children }: { children: ReactNode }) {
  return <ToastCtx.Provider value={notify}>{children}</ToastCtx.Provider>;
}
export const useToast = () => useContext(ToastCtx);

// ---------- misc ----------

/** VITIP.ONE Tabs (M3): tab list semantics, aria-selected and arrow-key navigation come with the framework. */
export function Tabs(props: { tabs: { key: string; label: ReactNode }[]; value: string; onChange: (k: string) => void }) {
  return <TabRow {...props} />;
}

export function DL({ items }: { items: [ReactNode, ReactNode][] }) {
  return <dl className="dl">{items.map(([k, v], i) => <div key={i} style={{ display: 'contents' }}><dt>{k}</dt><dd>{v === null || v === undefined || v === '' ? <Unknown /> : v}</dd></div>)}</dl>;
}

export function When({ v }: { v?: string | null }) { return v ? <span className="nowrap">{fmtDateTime(v)}</span> : <span className="muted">—</span>; }
