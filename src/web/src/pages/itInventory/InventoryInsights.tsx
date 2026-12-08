import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { apiLinkClick, get, qs } from '../../api';
import { fmtDate, fmtDateTime, fmtMoney } from '../../format';
import { useRight, useTypes, useUrlState } from '../../hooks';
import { HBars, Kpi, VizPanel, type Bar } from '../../ui/charts';
import { Badge, DataTable, PageHead, Panel, QueryState, Restricted, SelectInput, StateMessage, TextInput } from '../../ui/kit';
import { FilterBar, type FilterChip } from '../../ui/FilterBar';
import { FilterChips } from '../../ui/recordView';
import './inventory.css';
import { Button } from '@vitip/web-framework/ui';
import { useInventoryOptions } from './InventoryList';
import { daysText, FREQ_LABEL, KIND_LABEL, KINDS, LISTS, RENEWAL_LABEL, renewalTone, type Kind } from './model';

const BASE = '/api/v1';
const KPI_GRID = { gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))' };
type Money = { currency: string; amount: number; records: number }[];
type Chart = { key: string; label: string; value: number }[];
type OverviewDto = {
  today: string;
  kpis: {
    total: number; hardware: number; hardwareUnits: number; software: number; seatsPurchased: number; seatsAssigned: number; cloud: number; services: number; active: number;
    availableHardware: number; availableHardwareUnits: number; assignedHardware: number; underMaintenance: number; expired: number; upcomingRenewals: number; overdueRenewals: number;
    withoutTechnicalOwner: number; withoutRenewalOwner: number;
  };
  costs: { oneTime: Money; monthly: Money; annual: Money; monthlyPrice: Money; excluded: number } | null;
  charts: { byKind: Chart; byStatus: Chart; byCountry: Chart; byBranch: Chart; byDepartment: Chart; renewals: Chart; licenses: { id: number; ref: string; name: string; purchased: number; assigned: number; available?: number }[] };
};

/** Shared filters of the overview and renewals: kind in view, location, department and vendor under Advanced filters. */
function useScopeFilters() {
  const [f, set] = useUrlState({ kind: '', country: '', branch: '', department: '', vendorId: '' });
  const t = useTypes();
  const opts = useInventoryOptions().data;
  const defs = [
    { key: 'country' as const, label: 'Country', options: t.filterOptions(LISTS.country), empty: 'All countries' },
    { key: 'branch' as const, label: 'Branch', options: t.filterOptions(LISTS.branch), empty: 'All branches' },
    { key: 'department' as const, label: 'Department', options: t.filterOptions(LISTS.department), empty: 'All departments' },
    { key: 'vendorId' as const, label: 'Vendor', options: (opts?.vendors ?? []).map(v => ({ value: String(v.id), label: v.name })), empty: 'All vendors' }
  ];
  const kinds = KINDS.map(k => ({ value: k, label: KIND_LABEL[k] }));
  const chips = [{ key: 'kind' as const, label: 'Kind', options: kinds }, ...defs].filter(x => f[x.key]).map(x => ({
    key: x.key, label: `${x.label}: ${x.options.find(o => o.value === f[x.key])?.label ?? f[x.key]}`, onClear: () => set({ [x.key]: '' })
  }));
  const bar = (
    <FilterBar chips={chips} onClearAll={() => set({ kind: '', country: '', branch: '', department: '', vendorId: '' })} advancedCount={defs.filter(x => f[x.key]).length}
      common={<SelectInput label="Kind" value={f.kind} onChange={v => set({ kind: v })} options={kinds} empty="All kinds" />}
      advanced={defs.map(x => <SelectInput key={x.key} label={x.label} value={f[x.key]} onChange={v => set({ [x.key]: v })} options={x.options} empty={x.empty} />)} />
  );
  return { f, bar };
}

const link = (params: Record<string, string>, extra: Record<string, string>) => `/inventory/items${qs({ ...params, ...extra })}`;
const moneyLine = (m: Money) => m.length === 0 ? '—' : m.map(x => fmtMoney(x.amount, x.currency)).join(' · ');
type Breakdown = 'byCountry' | 'byBranch' | 'byDepartment';
const BREAKDOWN: { key: Breakdown; label: string; param: string }[] = [
  { key: 'byCountry', label: 'Country', param: 'country' }, { key: 'byBranch', label: 'Branch', param: 'branch' }, { key: 'byDepartment', label: 'Department', param: 'department' }
];

export function InventoryOverview() {
  const { f, bar } = useScopeFilters();
  const [by, setBy] = useState<Breakdown>('byCountry');
  const q = useQuery({ queryKey: ['inventory-overview', f], queryFn: () => get<OverviewDto>(`/inventory/overview${qs(f)}`) });
  const d = q.data;
  const k = d?.kpis;
  const toBars = (c: Chart, param?: string): Bar[] => c.map(x => ({ key: x.key, label: x.label, value: x.value, link: param ? link(f, { [param]: x.key || 'none' }) : null }));
  // Redesign (8 Dec 2026): four counts by kind, one list of what needs attention (only what is not zero), cost on one panel,
  // and one switchable breakdown instead of five charts side by side.
  const attention = k ? [
    { n: k.overdueRenewals, text: 'overdue renewals', to: '/inventory/renewals?window=overdue', tone: 'bad' as const },
    { n: k.expired, text: 'expired subscriptions', to: '/inventory/renewals?window=expired', tone: 'bad' as const },
    { n: k.withoutRenewalOwner, text: 'renewals without an owner', to: null, tone: 'bad' as const },
    { n: k.upcomingRenewals, text: 'renewals in the next 90 days', to: '/inventory/renewals', tone: 'warn' as const },
    { n: k.underMaintenance, text: 'under maintenance', to: link(f, { status: 'UnderMaintenance' }), tone: 'warn' as const },
    { n: k.withoutTechnicalOwner, text: 'without a technical owner', to: null, tone: 'warn' as const }
  ].filter(x => x.n > 0) : [];
  const breakdown = BREAKDOWN.find(x => x.key === by)!;
  const licenses = [...(d?.charts.licenses ?? [])].sort((a, b) => b.assigned / b.purchased - a.assigned / a.purchased).slice(0, 5);
  return (
    <>
      <PageHead title="Inventory" crumbs={[{ label: 'Inventory' }]} sub="Amounts are shown per currency and never added across currencies." />
      {bar}
      <QueryState q={q}>{d && k && <>
        <div className="mb-4 grid gap-3" style={KPI_GRID}>
          <Kpi label="Hardware" value={k.hardware} lines={[{ text: `${k.assignedHardware} assigned · ${k.availableHardware} available` }]} to={link(f, { kind: 'Hardware' })} />
          <Kpi label="Software & licenses" value={k.software} lines={[{ text: `${k.seatsAssigned} of ${k.seatsPurchased} seats in use` }]} to={link(f, { kind: 'Software' })} />
          <Kpi label="Cloud & hosting" value={k.cloud} to={link(f, { kind: 'Cloud' })} />
          <Kpi label="Other IT services" value={k.services} to={link(f, { kind: 'Service' })} />
        </div>
        <div className="cols">
          <Panel title="Needs attention">
            {attention.length === 0 ? <StateMessage kind="none">Nothing needs attention.</StateMessage>
              : <ul className="inv-attention">{attention.map(x => <li key={x.text}><Badge tone={x.tone}>{x.n}</Badge>{x.to ? <Link to={x.to}>{x.text}</Link> : <span>{x.text}</span>}</li>)}</ul>}
          </Panel>
          {d.costs ? <Panel title="Recurring cost">
            <table className="inv-cost">
              <thead><tr><th scope="col">Currency</th><th scope="col" title="Recurring costs converted to a monthly amount (quarterly ÷ 3, semi-annual ÷ 6, annual ÷ 12).">Per month</th><th scope="col">Per year</th></tr></thead>
              <tbody>{[...new Set([...d.costs.monthly, ...d.costs.annual].map(x => x.currency))].map(c => <tr key={c}>
                <th scope="row">{c}</th>
                <td>{fmtMoney(d.costs!.monthly.find(x => x.currency === c)?.amount, c) || '—'}</td>
                <td>{fmtMoney(d.costs!.annual.find(x => x.currency === c)?.amount, c) || '—'}</td>
              </tr>)}</tbody>
            </table>
            <p className="hint">One-time: {moneyLine(d.costs.oneTime)} · Charged to customers per month: {moneyLine(d.costs.monthlyPrice)}.
              {' '}Ended items are not counted.{d.costs.excluded ? ` ${d.costs.excluded} item(s) billed "Other" are left out.` : ''}</p>
          </Panel> : <Panel title="Recurring cost"><Restricted need="Cost and price need the Inventory financial right." /></Panel>}
        </div>
        <div className="cols">
          <VizPanel title="Upcoming renewals" table={{ columns: ['Window', 'Items'], rows: d.charts.renewals.map(x => [x.label, x.value]) }}>
            <HBars data={toBars(d.charts.renewals, 'renewal')} colorOf={b => b.key === 'overdue' ? '#b00020' : b.key === 'd7' ? '#e6932b' : '#007db3'} empty="Nothing renews in the next 90 days." />
          </VizPanel>
          <VizPanel title="By status" table={{ columns: ['Status', 'Records'], rows: d.charts.byStatus.map(x => [x.label, x.value]) }}>
            <HBars data={toBars(d.charts.byStatus, 'status')} />
          </VizPanel>
        </div>
        <div className="cols">
          <VizPanel title={`By ${breakdown.label.toLowerCase()}`} table={{ columns: [breakdown.label, 'Records'], rows: d.charts[by].map(x => [x.label, x.value]) }}>
            <FilterChips label="Break down by" value={by} onChange={setBy} options={BREAKDOWN.map(x => ({ key: x.key, label: x.label }))} />
            <HBars data={toBars(by === 'byDepartment' ? d.charts[by].filter(x => x.key) : d.charts[by], breakdown.param)} empty="Nothing recorded." />
          </VizPanel>
          <Panel title="Busiest licenses" pad={false} actions={<Link to="/inventory/reports?report=license-utilization">All licenses</Link>}>
            <DataTable rowKey={r => r.id} rows={licenses} tools={false} empty="none" emptyMessage="No licenses with purchased seats recorded." columns={[
              { key: 'name', header: 'License', render: r => <Link to={`/inventory/${r.id}`}>{r.name}</Link> },
              { key: 'used', header: 'Seats in use', className: 'num', render: r => `${r.assigned} of ${r.purchased}` },
              { key: 'pct', header: 'Used', render: r => { const pct = Math.round(100 * r.assigned / r.purchased); return <Badge tone={pct >= 100 ? 'bad' : pct >= 90 ? 'warn' : 'good'}>{pct}%</Badge>; } }
            ]} />
          </Panel>
        </div>
      </>}</QueryState>
    </>
  );
}

type RenewalRow = {
  id: number; ref: string; name: string; kind: string; typeCode: string; categoryCode?: string; status: string; vendor?: string; renewalOwner?: string; technicalOwner?: string; technicalTeam?: string;
  renewalStatus: string; autoRenew: boolean; noticeDays?: number; dueDate?: string; actionDate?: string; noticeDeadline?: string; daysLeft?: number; expirationDate?: string;
  cost?: number; price?: number; currencyCode?: string; billingFrequency?: string;
};
type Completed = { id: number; itemId: number; itemRef: string; itemName: string; renewedAt: string; renewedBy?: string; previousExpiration?: string; newExpiration?: string; newNextRenewal?: string; previousCost?: number; newCost?: number; currencyCode?: string; notes?: string };
type RenewalsDto = { today: string; expired: RenewalRow[]; overdue: RenewalRow[]; d7: RenewalRow[]; d30: RenewalRow[]; d60: RenewalRow[]; d90: RenewalRow[]; completed: Completed[]; financialHidden: boolean };
type RenewalWindow = 'due' | 'overdue' | 'd7' | 'd30' | 'd60' | 'd90' | 'expired' | 'completed';

export function InventoryRenewals() {
  const { f, bar } = useScopeFilters();
  const [w, setW] = useUrlState({ window: 'due' });
  const canExport = useRight('Inventory', 'Export');
  const q = useQuery({ queryKey: ['inventory-renewals', f], queryFn: () => get<RenewalsDto>(`/inventory/renewals${qs(f)}`) });
  const d = q.data;
  // Redesign (8 Dec 2026): one table with a chip per window (with its count) instead of seven tables, most of them empty.
  const windows: { key: RenewalWindow; label: string; rows?: RenewalRow[] }[] = [
    { key: 'due', label: 'All due in 90 days', rows: d && [...d.overdue, ...d.d7, ...d.d30, ...d.d60, ...d.d90] },
    { key: 'overdue', label: 'Overdue', rows: d?.overdue }, { key: 'd7', label: '7 days', rows: d?.d7 }, { key: 'd30', label: '8–30 days', rows: d?.d30 },
    { key: 'd60', label: '31–60 days', rows: d?.d60 }, { key: 'd90', label: '61–90 days', rows: d?.d90 }, { key: 'expired', label: 'Expired', rows: d?.expired }
  ];
  const current = (w.window || 'due') as RenewalWindow;
  const shown = windows.find(x => x.key === current);
  const exportUrl = `${BASE}/inventory/reports/upcoming-renewals/export${qs(f)}`;
  return (
    <>
      <PageHead title="Renewals" crumbs={[{ to: '/inventory/overview', label: 'Inventory' }, { label: 'Renewals' }]}
        sub="Act by the date shown: when a cancellation notice period is recorded, that is the notice deadline."
        actions={canExport && <Button variant="secondary" asChild><a href={exportUrl} onClick={apiLinkClick(exportUrl)}>Export</a></Button>} />
      {bar}
      <QueryState q={q}>{d && <>
        <FilterChips label="Renewal window" value={current} onChange={k => setW({ window: k })}
          options={[...windows.map(x => ({ key: x.key, label: x.label, count: x.rows?.length ?? 0 })), { key: 'completed' as const, label: 'Renewed recently', count: d.completed.length }]} />
        <div className="mt-3">
        {shown ? <Panel pad={false}>
          <DataTable<RenewalRow> rowKey={r => r.id} rows={shown.rows} tools={false} empty="none" emptyMessage="Nothing in this window." columns={[
            { key: 'name', header: 'Item', priority: 'primary', render: r => <><Link to={`/inventory/${r.id}`}>{r.name}</Link><div className="hint">{[r.ref, r.vendor].filter(Boolean).join(' · ')}</div></> },
            { key: 'action', header: 'Act by', priority: 'primary', render: r => <>{fmtDate(r.actionDate)}{r.daysLeft != null && <div className={r.daysLeft < 0 ? 'hint err' : 'hint'}>{daysText(r.daysLeft)}{r.noticeDeadline ? ' · notice deadline' : ''}</div>}</> },
            { key: 'owner', header: 'Renewal owner', render: r => r.renewalOwner ?? <span className="err">Not assigned</span> },
            ...(d.financialHidden ? [] : [{ key: 'cost', header: 'Cost', className: 'num', render: (r: RenewalRow) => r.cost != null ? <>{fmtMoney(r.cost, r.currencyCode)}<div className="hint">{FREQ_LABEL[r.billingFrequency ?? ''] ?? ''}</div></> : '' }]),
            { key: 'status', header: 'Decision', render: r => <><Badge tone={renewalTone(r.renewalStatus)}>{RENEWAL_LABEL[r.renewalStatus] ?? r.renewalStatus}</Badge>{r.autoRenew && <div className="hint">Renews automatically</div>}</> }
          ]} />
        </Panel> : <Panel pad={false}>
          <DataTable<Completed> rowKey={r => r.id} rows={d.completed} tools={false} empty="none" emptyMessage="No renewals recorded in the last 90 days." columns={[
            { key: 'item', header: 'Item', render: r => <><Link to={`/inventory/${r.itemId}`}>{r.itemName}</Link><div className="hint mono">{r.itemRef}</div></> },
            { key: 'at', header: 'Renewed', render: r => <>{fmtDateTime(r.renewedAt)}{r.renewedBy && <div className="hint">by {r.renewedBy}</div>}</> },
            { key: 'period', header: 'Expiry (before → after)', render: r => `${fmtDate(r.previousExpiration) || '—'} → ${fmtDate(r.newExpiration) || '—'}` },
            ...(d.financialHidden ? [] : [{ key: 'cost', header: 'Cost (before → after)', render: (r: Completed) => r.previousCost == null && r.newCost == null ? '' : `${fmtMoney(r.previousCost, r.currencyCode) || '—'} → ${fmtMoney(r.newCost, r.currencyCode) || '—'}` }]),
            { key: 'notes', header: 'Notes', render: r => r.notes }
          ]} />
        </Panel>}
        </div>
      </>}</QueryState>
    </>
  );
}

const REPORTS: { key: string; title: string; group: string; about: string }[] = [
  { key: 'register', title: 'Inventory register', group: 'Inventory', about: 'Every record with its main fields.' },
  { key: 'by-type', title: 'By type and category', group: 'Inventory', about: 'Records grouped by type and category.' },
  { key: 'by-vendor', title: 'By vendor', group: 'Inventory', about: 'Records grouped by vendor or provider.' },
  { key: 'by-country', title: 'By country', group: 'Location', about: 'Records grouped by country.' },
  { key: 'by-branch', title: 'By branch', group: 'Location', about: 'Records grouped by branch.' },
  { key: 'by-department', title: 'By department', group: 'Ownership', about: 'Records grouped by beneficiary department (every department an item serves).' },
  { key: 'by-employee', title: 'By assigned employee', group: 'Ownership', about: 'Hardware and license seats held by each person.' },
  { key: 'by-customer', title: 'By beneficiary customer', group: 'Ownership', about: 'Records grouped by the customers they serve.' },
  { key: 'by-technical-owner', title: 'By technical owner', group: 'Ownership', about: 'Records grouped by technical owner or team.' },
  { key: 'unassigned-hardware', title: 'Unassigned hardware', group: 'Hardware', about: 'Hardware without a holder: available, in maintenance, planned or ordered.' },
  { key: 'warranty', title: 'Warranty expiration', group: 'Hardware', about: 'Hardware by warranty expiry date.' },
  { key: 'setup', title: 'Setup checklist', group: 'Hardware', about: 'Which setup steps are done on each device.' },
  { key: 'license-utilization', title: 'License utilization', group: 'Software', about: 'Purchased, used and available seats per license.' },
  { key: 'upcoming-renewals', title: 'Upcoming renewals', group: 'Renewals', about: 'Overdue and next-90-day renewals, by act-by date.' },
  { key: 'expired', title: 'Expired subscriptions', group: 'Renewals', about: 'Licenses and services whose period has ended.' },
  { key: 'renewal-history', title: 'Renewal history', group: 'Renewals', about: 'Every recorded renewal with previous and new dates and amounts.' }
];

type ReportDto = { key: string; title: string; columns: string[]; rows: (string | number | null)[][]; financialHidden: boolean };

export function InventoryReports() {
  const [f, set] = useUrlState({ report: '', kind: '', country: '', branch: '', department: '', vendorId: '', q: '' });
  const t = useTypes();
  const opts = useInventoryOptions().data;
  const canExport = useRight('Inventory', 'Export');
  const params = { kind: f.kind, country: f.country, branch: f.branch, department: f.department, vendorId: f.vendorId, q: f.q };
  const q = useQuery({ queryKey: ['inventory-report', f], queryFn: () => get<ReportDto>(`/inventory/reports/${f.report}${qs(params)}`), enabled: !!f.report });
  const r = q.data;
  const groups = [...new Set(REPORTS.map(x => x.group))];
  return (
    <>
      <PageHead title="Inventory reports" crumbs={[{ to: '/inventory/overview', label: 'Inventory' }, { label: 'Reports' }]}
        sub="Choose a report, then filter and export it. Cost and price columns need the Inventory financial right." />
      {!f.report ? <div className="cols">{groups.map(g => (
        <Panel key={g} title={g}>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">{REPORTS.filter(x => x.group === g).map(x => <li key={x.key}><Link to={`/inventory/reports${qs({ report: x.key })}`}><b>{x.title}</b></Link><div className="hint">{x.about}</div></li>)}</ul>
        </Panel>))}</div> : <>
        <FilterBar advancedCount={[f.kind, f.country, f.branch, f.department, f.vendorId].filter(Boolean).length}
          onClearAll={() => set({ kind: '', country: '', branch: '', department: '', vendorId: '', q: '' })}
          chips={[f.kind && { key: 'kind', label: `Kind: ${KIND_LABEL[f.kind as Kind]}`, onClear: () => set({ kind: '' }) },
            f.country && { key: 'country', label: `Country: ${t.name(LISTS.country, f.country)}`, onClear: () => set({ country: '' }) },
            f.branch && { key: 'branch', label: `Branch: ${t.name(LISTS.branch, f.branch)}`, onClear: () => set({ branch: '' }) },
            f.department && { key: 'department', label: `Department: ${t.name(LISTS.department, f.department)}`, onClear: () => set({ department: '' }) },
            f.vendorId && { key: 'vendorId', label: `Vendor: ${opts?.vendors.find(v => String(v.id) === f.vendorId)?.name ?? f.vendorId}`, onClear: () => set({ vendorId: '' }) }
          ].filter((x): x is FilterChip => !!x)}
          common={<>
            <SelectInput label="Report" value={f.report} onChange={v => set({ report: v })} options={REPORTS.map(x => ({ value: x.key, label: `${x.group} · ${x.title}` }))} empty="— Choose a report —" />
            <TextInput label="Search" value={f.q} onChange={v => set({ q: v })} placeholder="ID, name, serial, holder…" />
          </>}
          advanced={<>
            <SelectInput label="Kind" value={f.kind} onChange={v => set({ kind: v })} options={KINDS.map(k => ({ value: k, label: KIND_LABEL[k] }))} empty="All kinds" />
            <SelectInput label="Country" value={f.country} onChange={v => set({ country: v })} options={t.filterOptions(LISTS.country)} empty="All countries" />
            <SelectInput label="Branch" value={f.branch} onChange={v => set({ branch: v })} options={t.filterOptions(LISTS.branch)} empty="All branches" />
            <SelectInput label="Department" value={f.department} onChange={v => set({ department: v })} options={t.filterOptions(LISTS.department)} empty="All departments" />
            <SelectInput label="Vendor" value={f.vendorId} onChange={v => set({ vendorId: v })} options={(opts?.vendors ?? []).map(v => ({ value: String(v.id), label: v.name }))} empty="All vendors" />
          </>} />
        <QueryState q={q}>{r && <Panel title={r.title} pad={false} actions={canExport && <>
          <Button size="sm" variant="secondary" asChild><a href={`${BASE}/inventory/reports/${r.key}/export${qs({ ...params, format: 'xlsx' })}`} onClick={apiLinkClick(`${BASE}/inventory/reports/${r.key}/export${qs({ ...params, format: 'xlsx' })}`)}>Excel</a></Button>{' '}
          <Button size="sm" variant="secondary" asChild><a href={`${BASE}/inventory/reports/${r.key}/export${qs({ ...params, format: 'csv' })}`} onClick={apiLinkClick(`${BASE}/inventory/reports/${r.key}/export${qs({ ...params, format: 'csv' })}`)}>CSV</a></Button></>}>
          {r.rows.length === 0 ? <StateMessage kind="none">No records match.</StateMessage>
            : <DataTable rowKey={row => r.rows.indexOf(row)} rows={r.rows} exportName={`inventory-${r.key}`} empty="none"
              columns={r.columns.map((c, i) => ({ key: String(i), header: c, render: (row: (string | number | null)[]) => row[i] === null || row[i] === undefined ? '' : String(row[i]) }))} />}
        </Panel>}</QueryState>
      </>}
    </>
  );
}
