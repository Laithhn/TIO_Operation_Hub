import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { apiLinkClick, get, qs } from '../../api';
import { fmtDate, fmtDateTime, fmtMoney } from '../../format';
import { useRight, useTypes, useUrlState } from '../../hooks';
import { CAT, Donut, HBars, Kpi, VizPanel, type Bar } from '../../ui/charts';
import { Badge, DataTable, PageHead, Panel, QueryState, Restricted, SelectInput, StateMessage, TextInput } from '../../ui/kit';
import { Button } from '@vitip/web-framework/ui';
import { useInventoryOptions } from './InventoryList';
import { daysText, FREQ_LABEL, KIND_LABEL, KINDS, LISTS, RENEWAL_LABEL, renewalTone } from './model';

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

/** Shared filter bar of the overview, renewals and reports: kind, country, branch, department. */
function useScopeFilters() {
  const [f, set] = useUrlState({ kind: '', country: '', branch: '', department: '', vendorId: '' });
  const t = useTypes();
  const opts = useInventoryOptions().data;
  const bar = (
    <div className="toolbar">
      <SelectInput label="Kind" value={f.kind} onChange={v => set({ kind: v })} options={KINDS.map(k => ({ value: k, label: KIND_LABEL[k] }))} empty="All kinds" />
      <SelectInput label="Country" value={f.country} onChange={v => set({ country: v })} options={t.filterOptions(LISTS.country)} empty="All countries" />
      <SelectInput label="Branch" value={f.branch} onChange={v => set({ branch: v })} options={t.filterOptions(LISTS.branch)} empty="All branches" />
      <SelectInput label="Department" value={f.department} onChange={v => set({ department: v })} options={t.filterOptions(LISTS.department)} empty="All departments" />
      <SelectInput label="Vendor" value={f.vendorId} onChange={v => set({ vendorId: v })} options={(opts?.vendors ?? []).map(v => ({ value: String(v.id), label: v.name }))} empty="All vendors" />
    </div>
  );
  return { f, bar };
}

const link = (params: Record<string, string>, extra: Record<string, string>) => `/inventory/items${qs({ ...params, ...extra })}`;
const moneyLine = (m: Money) => m.length === 0 ? '—' : m.map(x => fmtMoney(x.amount, x.currency)).join(' · ');

export function InventoryOverview() {
  const { f, bar } = useScopeFilters();
  const q = useQuery({ queryKey: ['inventory-overview', f], queryFn: () => get<OverviewDto>(`/inventory/overview${qs(f)}`) });
  const d = q.data;
  const k = d?.kpis;
  const toBars = (c: Chart, param?: string): Bar[] => c.map(x => ({ key: x.key, label: x.label, value: x.value, link: param ? link(f, { [param]: x.key || 'none' }) : null }));
  return (
    <>
      <PageHead title="Inventory overview" crumbs={[{ label: 'Inventory' }]}
        sub="What IT assets and services TIO has, where they are, who uses them and what renews next. Amounts are shown per currency and never added across currencies." />
      {bar}
      <QueryState q={q}>{d && k && <>
        <div className="mb-4 grid gap-3" style={KPI_GRID}>
          <Kpi label="Inventory records" value={k.total} lines={[{ text: `${k.active} in use` }]} to={link(f, {})} />
          <Kpi label="Hardware" value={k.hardware} lines={[{ text: `${k.hardwareUnits} units · ${k.assignedHardware} assigned` }, { text: `${k.availableHardware} available` }]} to={link(f, { kind: 'Hardware' })} />
          <Kpi label="Software & licenses" value={k.software} lines={[{ text: `${k.seatsAssigned} of ${k.seatsPurchased} seats in use` }]} to={link(f, { kind: 'Software' })} />
          <Kpi label="Cloud & hosting" value={k.cloud} to={link(f, { kind: 'Cloud' })} />
          <Kpi label="Other IT services" value={k.services} to={link(f, { kind: 'Service' })} />
        </div>
        <div className="mb-4 grid gap-3" style={KPI_GRID}>
          <Kpi size="small" label="Renewals in the next 90 days" value={k.upcomingRenewals} status={k.upcomingRenewals ? 'warning' : 'healthy'} to="/inventory/renewals" />
          <Kpi size="small" label="Overdue renewals" value={k.overdueRenewals} status={k.overdueRenewals ? 'critical' : 'healthy'} to="/inventory/renewals" />
          <Kpi size="small" label="Expired subscriptions" value={k.expired} status={k.expired ? 'critical' : 'healthy'} to={link(f, { renewal: 'expired' })} />
          <Kpi size="small" label="Under maintenance" value={k.underMaintenance} status={k.underMaintenance ? 'warning' : 'neutral'} to={link(f, { status: 'UnderMaintenance' })} />
          <Kpi size="small" label="Without a technical owner" value={k.withoutTechnicalOwner} status={k.withoutTechnicalOwner ? 'warning' : 'healthy'} />
          <Kpi size="small" label="Renewals without an owner" value={k.withoutRenewalOwner} status={k.withoutRenewalOwner ? 'critical' : 'healthy'} />
        </div>
        {d.costs ? <Panel title="Recurring cost by currency">
          <div className="mb-4 grid gap-3" style={KPI_GRID}>
            <Kpi size="small" label="Monthly cost" value={moneyLine(d.costs.monthly)} tooltip="Recurring costs converted to a monthly amount (quarterly ÷ 3, semi-annual ÷ 6, annual ÷ 12)." />
            <Kpi size="small" label="Annual cost" value={moneyLine(d.costs.annual)} />
            <Kpi size="small" label="One-time cost" value={moneyLine(d.costs.oneTime)} />
            <Kpi size="small" label="Monthly price to customers" value={moneyLine(d.costs.monthlyPrice)} />
          </div>
          <p className="hint">Items that have ended are not counted.{d.costs.excluded ? ` ${d.costs.excluded} item(s) with billing frequency "Other" are not in the monthly and annual totals.` : ''}</p>
        </Panel> : <Panel title="Recurring cost by currency"><Restricted need="Cost and price need the Inventory financial right." /></Panel>}
        <div className="cols">
          <VizPanel title="By kind" table={{ columns: ['Kind', 'Records'], rows: d.charts.byKind.map(x => [x.label, x.value]) }}>
            <Donut data={toBars(d.charts.byKind, 'kind')} colorOf={(_, i) => CAT[i % CAT.length]} centerLabel="records" />
          </VizPanel>
          <VizPanel title="By status" table={{ columns: ['Status', 'Records'], rows: d.charts.byStatus.map(x => [x.label, x.value]) }}>
            <HBars data={toBars(d.charts.byStatus, 'status')} />
          </VizPanel>
          <VizPanel title="By country" table={{ columns: ['Country', 'Records'], rows: d.charts.byCountry.map(x => [x.label, x.value]) }}>
            <HBars data={toBars(d.charts.byCountry, 'country')} />
          </VizPanel>
          <VizPanel title="By branch" table={{ columns: ['Branch', 'Records'], rows: d.charts.byBranch.map(x => [x.label, x.value]) }}>
            <HBars data={toBars(d.charts.byBranch, 'branch')} />
          </VizPanel>
          <VizPanel title="By beneficiary department" table={{ columns: ['Department', 'Records'], rows: d.charts.byDepartment.map(x => [x.label, x.value]) }}>
            <HBars data={toBars(d.charts.byDepartment.filter(x => x.key), 'department')} empty="No beneficiary departments recorded." />
          </VizPanel>
          <VizPanel title="Upcoming renewals" table={{ columns: ['Window', 'Items'], rows: d.charts.renewals.map(x => [x.label, x.value]) }}>
            <HBars data={toBars(d.charts.renewals, 'renewal')} colorOf={b => b.key === 'overdue' ? '#b00020' : b.key === 'd7' ? '#e6932b' : '#007db3'} empty="Nothing renews in the next 90 days." />
          </VizPanel>
        </div>
        <Panel title="License utilization" pad={false}>
          <DataTable rowKey={r => r.id} rows={d.charts.licenses} tools={false} empty="none" emptyMessage="No licenses with purchased seats recorded." columns={[
            { key: 'name', header: 'License', render: r => <Link to={`/inventory/${r.id}`}>{r.name}</Link> },
            { key: 'used', header: 'Seats in use', className: 'num', render: r => `${r.assigned} of ${r.purchased}` },
            { key: 'pct', header: 'Utilization', render: r => { const pct = Math.round(100 * r.assigned / r.purchased); return <Badge tone={pct >= 100 ? 'bad' : pct >= 90 ? 'warn' : 'good'}>{pct}%</Badge>; } },
            { key: 'avail', header: 'Available', className: 'num', render: r => r.available ?? '' }
          ]} />
        </Panel>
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

export function InventoryRenewals() {
  const { f, bar } = useScopeFilters();
  const t = useTypes();
  const canExport = useRight('Inventory', 'Export');
  const q = useQuery({ queryKey: ['inventory-renewals', f], queryFn: () => get<RenewalsDto>(`/inventory/renewals${qs(f)}`) });
  const d = q.data;
  const section = (title: string, rows: RenewalRow[] | undefined, tone: 'bad' | 'warn' | 'info' | 'neutral', none: string) => (
    <Panel title={<>{title} <Badge tone={rows?.length ? tone : 'neutral'}>{rows?.length ?? 0}</Badge></>} pad={false}>
      <DataTable<RenewalRow> rowKey={r => r.id} rows={rows} tools={false} empty="none" emptyMessage={none} columns={[
        { key: 'name', header: 'Item', priority: 'primary', render: r => <><Link to={`/inventory/${r.id}`}>{r.name}</Link><div className="hint mono">{r.ref} · {t.name(LISTS.category, r.categoryCode)}</div></> },
        { key: 'vendor', header: 'Vendor', render: r => r.vendor },
        { key: 'due', header: 'Renewal / expiry', render: r => fmtDate(r.dueDate) },
        { key: 'action', header: 'Act by', priority: 'primary', render: r => <>{fmtDate(r.actionDate)}{r.noticeDeadline && <div className="hint">cancellation notice ({r.noticeDays} days)</div>}{r.daysLeft != null && <div className={r.daysLeft < 0 ? 'hint err' : 'hint'}>{daysText(r.daysLeft)}</div>}</> },
        { key: 'owner', header: 'Renewal owner', render: r => r.renewalOwner ?? <span className="err">Not assigned</span> },
        { key: 'tech', header: 'Technical owner', render: r => r.technicalOwner ?? r.technicalTeam ?? '' },
        { key: 'auto', header: 'Auto-renews', render: r => r.autoRenew ? 'Yes' : 'No' },
        ...(d?.financialHidden ? [] : [{ key: 'cost', header: 'Cost', className: 'num', render: (r: RenewalRow) => r.cost != null ? <>{fmtMoney(r.cost, r.currencyCode)}<div className="hint">{FREQ_LABEL[r.billingFrequency ?? ''] ?? ''}</div></> : '' }]),
        { key: 'status', header: 'Renewal status', render: r => <Badge tone={renewalTone(r.renewalStatus)}>{RENEWAL_LABEL[r.renewalStatus] ?? r.renewalStatus}</Badge> }
      ]} />
    </Panel>
  );
  return (
    <>
      <PageHead title="Renewals" crumbs={[{ to: '/inventory', label: 'Inventory' }, { label: 'Renewals' }]}
        sub="Licenses, subscriptions, cloud services, IT services and warranties that need a renewal decision. When a cancellation notice period is recorded, the act-by date is the notice deadline."
        actions={canExport && <Button variant="secondary" asChild><a href={`${BASE}/inventory/reports/upcoming-renewals/export${qs(f)}`} onClick={apiLinkClick(`${BASE}/inventory/reports/upcoming-renewals/export${qs(f)}`)}>Export</a></Button>} />
      {bar}
      <QueryState q={q}>{d && <>
        {section('Overdue', d.overdue, 'bad', 'Nothing overdue.')}
        {section('Within 7 days', d.d7, 'bad', 'Nothing in the next 7 days.')}
        {section('8 to 30 days', d.d30, 'warn', 'Nothing in this window.')}
        {section('31 to 60 days', d.d60, 'info', 'Nothing in this window.')}
        {section('61 to 90 days', d.d90, 'info', 'Nothing in this window.')}
        {section('Expired subscriptions', d.expired, 'bad', 'No expired subscriptions.')}
        <Panel title="Renewed in the last 90 days" pad={false}>
          <DataTable<Completed> rowKey={r => r.id} rows={d.completed} tools={false} empty="none" emptyMessage="No renewals recorded in this period." columns={[
            { key: 'item', header: 'Item', render: r => <><Link to={`/inventory/${r.itemId}`}>{r.itemName}</Link><div className="hint mono">{r.itemRef}</div></> },
            { key: 'at', header: 'Renewed', render: r => <>{fmtDateTime(r.renewedAt)}{r.renewedBy && <div className="hint">by {r.renewedBy}</div>}</> },
            { key: 'period', header: 'Expiry (before → after)', render: r => `${fmtDate(r.previousExpiration) || '—'} → ${fmtDate(r.newExpiration) || '—'}` },
            ...(d.financialHidden ? [] : [{ key: 'cost', header: 'Cost (before → after)', render: (r: Completed) => r.previousCost == null && r.newCost == null ? '' : `${fmtMoney(r.previousCost, r.currencyCode) || '—'} → ${fmtMoney(r.newCost, r.currencyCode) || '—'}` }]),
            { key: 'notes', header: 'Notes', render: r => r.notes }
          ]} />
        </Panel>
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
      <PageHead title="Inventory reports" crumbs={[{ to: '/inventory', label: 'Inventory' }, { label: 'Reports' }]}
        sub="Every report can be filtered and exported to Excel or CSV. Cost and price columns appear only with the Inventory financial right. Exports are recorded in the change history." />
      {!f.report ? <div className="cols">{groups.map(g => (
        <Panel key={g} title={g}>
          <ul className="m-0 flex list-none flex-col gap-3 p-0">{REPORTS.filter(x => x.group === g).map(x => <li key={x.key}><Link to={`/inventory/reports${qs({ report: x.key })}`}><b>{x.title}</b></Link><div className="hint">{x.about}</div></li>)}</ul>
        </Panel>))}</div> : <>
        <div className="toolbar">
          <SelectInput label="Report" value={f.report} onChange={v => set({ report: v })} options={REPORTS.map(x => ({ value: x.key, label: `${x.group} · ${x.title}` }))} empty="— Choose a report —" />
          <SelectInput label="Kind" value={f.kind} onChange={v => set({ kind: v })} options={KINDS.map(k => ({ value: k, label: KIND_LABEL[k] }))} empty="All kinds" />
          <SelectInput label="Country" value={f.country} onChange={v => set({ country: v })} options={t.filterOptions(LISTS.country)} empty="All countries" />
          <SelectInput label="Branch" value={f.branch} onChange={v => set({ branch: v })} options={t.filterOptions(LISTS.branch)} empty="All branches" />
          <SelectInput label="Department" value={f.department} onChange={v => set({ department: v })} options={t.filterOptions(LISTS.department)} empty="All departments" />
          <SelectInput label="Vendor" value={f.vendorId} onChange={v => set({ vendorId: v })} options={(opts?.vendors ?? []).map(v => ({ value: String(v.id), label: v.name }))} empty="All vendors" />
          <TextInput label="Search" value={f.q} onChange={v => set({ q: v })} placeholder="ID, name, serial, holder…" />
        </div>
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
