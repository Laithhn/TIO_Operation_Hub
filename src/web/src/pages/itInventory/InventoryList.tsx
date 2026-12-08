import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { apiLinkClick, get, qs, type Paged } from '../../api';
import { fmtDate, fmtMoney } from '../../format';
import { useRight, useTypes, useUrlState } from '../../hooks';
import { Badge, DataTable, PageHead, Pager, SelectInput, TextInput } from '../../ui/kit';
import { FilterBar } from '../../ui/FilterBar';
import { FilterChips } from '../../ui/recordView';
import './inventory.css';
import { Button } from '@vitip/web-framework/ui';
import { daysText, FREQ_LABEL, KIND_LABEL, KIND_PATH, KINDS, LISTS, RENEWAL_LABEL, renewalTone, STATUS_LABEL, statusTone, WINDOWS, type Kind, type Options, type Row } from './model';

const BASE = '/api/v1';

export function useInventoryOptions() {
  return useQuery({ queryKey: ['inventory-options'], queryFn: () => get<Options>('/inventory/options'), staleTime: 60_000 });
}

/** The kind fixed by the address (/inventory/hardware …), or none for /inventory/items. */
function useKindFromPath(): Kind | undefined {
  const { pathname } = useLocation();
  return KIND_PATH[pathname.split('/').filter(Boolean)[1] ?? ''];
}

export function InventoryList() {
  const fixedKind = useKindFromPath();
  const canCreate = useRight('Inventory', 'Create');
  const canExport = useRight('Inventory', 'Export');
  const t = useTypes();
  const opts = useInventoryOptions().data;
  const [f, set] = useUrlState({
    kind: '', type: '', category: '', status: '', country: '', branch: '', vendorId: '', department: '', technicalOwnerId: '', technicalTeamId: '', renewalOwnerId: '',
    holder: '', clientId: '', missingStep: '', renewal: '', archived: '', q: '', sort: '-ref', page: '1', pageSize: '25'
  });
  const kind = fixedKind ?? (f.kind as Kind | '');
  const params = { ...f, kind };
  const q = useQuery({ queryKey: ['inventory-items', params], queryFn: () => get<Paged<Row> & { financialHidden: boolean }>(`/inventory/items${qs(params)}`) });
  const fin = q.data ? !q.data.financialHidden : !!opts?.financial;
  const categories = t.all(LISTS.category).filter(c => !kind || c.category === kind).map(c => ({ value: c.code, label: c.isRetired ? `${c.label} (retired)` : c.label }));
  const types = t.all(LISTS.type).filter(c => !kind || c.category === kind).map(c => ({ value: c.code, label: c.label }));
  const statuses = (kind ? opts?.statuses[kind] : [...new Set(Object.values(opts?.statuses ?? {}).flat())]) ?? [];
  const people = (opts?.people ?? []).map(p => ({ value: String(p.id), label: p.name }));
  const filtered = Object.entries(f).some(([k, v]) => v && !['sort', 'page', 'pageSize', 'kind'].includes(k));
  const title = kind ? KIND_LABEL[kind] : 'All inventory';
  const exportUrl = `${BASE}/inventory/reports/register/export${qs({ ...params, page: undefined, pageSize: undefined, sort: undefined, renewal: undefined })}`;
  const hw = !kind || kind === 'Hardware';
  const sw = !kind || kind === 'Software';

  // Redesign (8 Dec 2026): search, status and renewal stay in view; the specialist filters sit under Advanced filters,
  // and every filter in force shows as a chip that can be removed.
  const vendors = (opts?.vendors ?? []).map(v => ({ value: String(v.id), label: v.name }));
  const teams = (opts?.teams ?? []).map(x => ({ value: String(x.id), label: x.name }));
  const clients = (opts?.clients ?? []).map(c => ({ value: String(c.id), label: `${c.code} · ${c.name}` }));
  const select = (key: keyof typeof f, label: string, options: { value: string; label: string }[], empty: string) => ({ key, label, options, empty });
  const advanced = [
    select('type', 'Type', types, 'Any type'),
    select('category', 'Category', categories, 'Any category'),
    select('country', 'Country', [...t.filterOptions(LISTS.country), { value: 'none', label: 'Not recorded' }], 'Any country'),
    select('branch', 'Branch', [...t.filterOptions(LISTS.branch), { value: 'none', label: 'Not recorded' }], 'Any branch'),
    select('department', 'Department', t.filterOptions(LISTS.department), 'Any department'),
    select('vendorId', 'Vendor', vendors, 'Any vendor'),
    select('technicalOwnerId', 'Technical owner', people, 'Anyone'),
    select('technicalTeamId', 'Technical team', teams, 'Any team'),
    select('renewalOwnerId', 'Renewal owner', people, 'Anyone'),
    select('clientId', 'Customer', clients, 'Any customer'),
    ...(hw ? [select('missingStep', 'Setup step not done', t.options(LISTS.setupStep), 'Any')] : []),
    select('archived', 'Records', [{ value: 'true', label: 'Archived only' }], 'Current')
  ];
  const common = [
    select('status', 'Status', statuses.map(s => ({ value: s, label: STATUS_LABEL[s] ?? s })), 'Any status'),
    select('renewal', 'Renewal', WINDOWS, 'Any')
  ];
  const chips = [...common, ...advanced].filter(x => f[x.key]).map(x => ({
    key: x.key, label: `${x.label}: ${x.options.find(o => o.value === f[x.key])?.label ?? f[x.key]}`, onClear: () => set({ [x.key]: '', page: '1' })
  }));
  if (f.holder) chips.push({ key: 'holder', label: `Holder: ${f.holder}`, onClear: () => set({ holder: '', page: '1' }) });
  const clearAll = () => set({ ...Object.fromEntries([...common, ...advanced].map(x => [x.key, ''])), holder: '', q: '', page: '1' });
  const renderSelect = (x: ReturnType<typeof select>) => <SelectInput key={x.key} label={x.label} value={f[x.key]} onChange={v => set({ [x.key]: v, page: '1' })} options={x.options} empty={x.empty} />;
  const kindTabs: { key: Kind | ''; label: string }[] = [{ key: '', label: 'All' }, ...KINDS.map(k => ({ key: k, label: KIND_LABEL[k] }))];

  return (
    <>
      <PageHead title={title} crumbs={[{ to: '/inventory/overview', label: 'Inventory' }, { label: title }]}
        actions={<>
          {canExport && <Button variant="secondary" asChild><a href={exportUrl} onClick={apiLinkClick(exportUrl)}>Export</a></Button>}
          {canCreate && <Button asChild><Link to={`/inventory/items/new${kind ? `?kind=${kind}` : ''}`}>+ New item</Link></Button>}
        </>} />
      {!fixedKind && <div className="inv-kinds"><FilterChips label="Kind" value={(f.kind || '') as Kind | ''} onChange={k => set({ kind: k, type: '', category: '', page: '1' })} options={kindTabs} /></div>}
      <FilterBar chips={chips} onClearAll={clearAll} advancedCount={advanced.filter(x => f[x.key]).length + (f.holder ? 1 : 0)}
        common={<>
          <TextInput label="Search" value={f.q} onChange={v => set({ q: v, page: '1' })} placeholder="ID, name, serial, tag, holder, host, vendor" />
          {common.map(renderSelect)}
        </>}
        advanced={<>
          {advanced.map(renderSelect)}
          {(hw || sw) && <TextInput label="Holder" value={f.holder} onChange={v => set({ holder: v, page: '1' })} placeholder="Employee name" />}
        </>} />
      <DataTable<Row> key={fin ? 'with-amounts' : 'no-amounts'} caption={title} rowKey={r => r.id} rows={q.data?.items} loading={q.isLoading} error={q.error} empty={filtered ? 'nomatch' : 'none'} sort={f.sort} onSort={s => set({ sort: s })}
        exportName={`inventory-${kind || 'all'}`} columnsKey={`inventory-list-v2-${kind || 'all'}`}
        columns={[
          { key: 'ref', header: 'ID', sort: 'ref', priority: 'primary', render: r => <Link to={`/inventory/${r.id}`} className="mono">{r.ref}</Link> },
          { key: 'name', header: 'Item', sort: 'name', priority: 'primary', render: r => <><Link to={`/inventory/${r.id}`}>{r.name}</Link>
            <div className="hint">{[t.name(LISTS.type, r.typeCode), r.serialNumber].filter(Boolean).join(' · ')}</div></> },
          { key: 'kind', header: 'Kind', defaultHidden: true, render: r => KIND_LABEL[r.kind] },
          { key: 'type', header: 'Type', sort: 'type', defaultHidden: true, render: r => t.name(LISTS.type, r.typeCode) },
          { key: 'category', header: 'Category', sort: 'category', defaultHidden: true, render: r => t.name(LISTS.category, r.categoryCode) },
          { key: 'vendor', header: 'Vendor', sort: 'vendor', defaultHidden: true, render: r => r.vendor },
          ...(hw || sw ? [{ key: 'holder', header: kind === 'Software' ? 'Seats' : kind === 'Hardware' ? 'Holder' : 'Holder / seats', sort: kind === 'Software' ? undefined : 'holder', render: (r: Row) => r.kind === 'Software'
            ? (r.purchasedSeats ? `${r.assignedSeats} of ${r.purchasedSeats} seats` : r.assignedSeats ? `${r.assignedSeats} in use` : '')
            : r.holder ?? (r.kind === 'Hardware' && r.quantity > 1 ? `${r.quantity} units` : '') }] : []),
          { key: 'location', header: 'Location', sort: 'country', render: r => [t.name(LISTS.country, r.countryCode), t.name(LISTS.branch, r.branchCode)].filter(Boolean).join(' · ') },
          { key: 'country', header: 'Country', sort: 'country', defaultHidden: true, render: r => t.name(LISTS.country, r.countryCode) },
          { key: 'branch', header: 'Branch', sort: 'branch', defaultHidden: true, render: r => t.name(LISTS.branch, r.branchCode) },
          { key: 'department', header: 'Beneficiary department', sort: 'department', defaultHidden: true, render: r => t.name(LISTS.department, r.beneficiaryDepartmentCode) },
          { key: 'technicalOwner', header: 'Technical owner', sort: 'technicalOwner', defaultHidden: true, render: r => r.technicalOwner ?? (r.technicalTeam ? `Team: ${r.technicalTeam}` : <span className="muted">None</span>) },
          ...(fin ? [
            { key: 'cost', header: 'Cost', sort: 'cost', className: 'num', defaultHidden: true, render: (r: Row) => r.cost != null ? <>{fmtMoney(r.cost, r.currencyCode)}<div className="hint">{FREQ_LABEL[r.billingFrequency ?? ''] ?? ''}</div></> : '' },
            { key: 'price', header: 'Price', sort: 'price', className: 'num', defaultHidden: true, render: (r: Row) => fmtMoney(r.price, r.currencyCode) }
          ] : []),
          { key: 'due', header: 'Renews / expires', sort: 'due', render: r => r.dueDate ? <>{fmtDate(r.dueDate)}{r.renewalRequired && r.daysLeft != null && r.daysLeft <= 90 && <div className={r.daysLeft < 0 ? 'hint err' : 'hint'}>{r.noticeDays ? 'Notice ' : ''}{daysText(r.daysLeft)}</div>}</> : '' },
          { key: 'renewal', header: 'Renewal', defaultHidden: true, render: r => r.renewalRequired ? <Badge tone={renewalTone(r.renewalStatus)}>{RENEWAL_LABEL[r.renewalStatus] ?? r.renewalStatus}</Badge> : '' },
          { key: 'status', header: 'Status', sort: 'status', priority: 'primary', render: r => <>{r.archivedAt ? <Badge tone="neutral">Archived</Badge> : <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status] ?? r.status}</Badge>}</> }
        ]} />
      {q.data && <Pager page={q.data.page} pageSize={q.data.pageSize} total={q.data.totalCount} onPage={p => set({ page: String(p) })} onSize={s => set({ pageSize: String(s) })} />}
    </>
  );
}
