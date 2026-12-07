import { useQuery } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { apiLinkClick, get, qs, type Paged } from '../../api';
import { fmtDate, fmtMoney } from '../../format';
import { useRight, useTypes, useUrlState } from '../../hooks';
import { Badge, DataTable, PageHead, Pager, SelectInput, TextInput } from '../../ui/kit';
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
  return (
    <>
      <PageHead title={title} crumbs={[{ to: '/inventory', label: 'Inventory' }, { label: title }]}
        sub="Hardware, software and licenses, cloud services and other IT services: who bought them, who uses them, who supports them and when they renew."
        actions={<>
          {canExport && <Button variant="secondary" asChild><a href={exportUrl} onClick={apiLinkClick(exportUrl)}>Export register</a></Button>}
          {canCreate && <Button asChild><Link to={`/inventory/items/new${kind ? `?kind=${kind}` : ''}`}>+ New item</Link></Button>}
        </>} />
      <div className="toolbar">
        <TextInput label="Search" value={f.q} onChange={v => set({ q: v, page: '1' })} placeholder="ID, name, serial, tag, model, holder, host, vendor" />
        {!fixedKind && <SelectInput label="Kind" value={f.kind} onChange={v => set({ kind: v, type: '', category: '', page: '1' })} options={KINDS.map(k => ({ value: k, label: KIND_LABEL[k] }))} empty="Any kind" />}
        <SelectInput label="Type" value={f.type} onChange={v => set({ type: v, page: '1' })} options={types} empty="Any type" />
        <SelectInput label="Category" value={f.category} onChange={v => set({ category: v, page: '1' })} options={categories} empty="Any category" />
        <SelectInput label="Status" value={f.status} onChange={v => set({ status: v, page: '1' })} options={statuses.map(s => ({ value: s, label: STATUS_LABEL[s] ?? s }))} empty="Any status" />
        <SelectInput label="Country" value={f.country} onChange={v => set({ country: v, page: '1' })} options={[...t.filterOptions(LISTS.country), { value: 'none', label: 'Not recorded' }]} empty="Any country" />
        <SelectInput label="Branch" value={f.branch} onChange={v => set({ branch: v, page: '1' })} options={[...t.filterOptions(LISTS.branch), { value: 'none', label: 'Not recorded' }]} empty="Any branch" />
        <SelectInput label="Department" value={f.department} onChange={v => set({ department: v, page: '1' })} options={t.filterOptions(LISTS.department)} empty="Any department" />
        <SelectInput label="Vendor" value={f.vendorId} onChange={v => set({ vendorId: v, page: '1' })} options={(opts?.vendors ?? []).map(v => ({ value: String(v.id), label: v.name }))} empty="Any vendor" />
        <SelectInput label="Technical owner" value={f.technicalOwnerId} onChange={v => set({ technicalOwnerId: v, page: '1' })} options={people} empty="Anyone" />
        <SelectInput label="Technical team" value={f.technicalTeamId} onChange={v => set({ technicalTeamId: v, page: '1' })} options={(opts?.teams ?? []).map(x => ({ value: String(x.id), label: x.name }))} empty="Any team" />
        <SelectInput label="Renewal owner" value={f.renewalOwnerId} onChange={v => set({ renewalOwnerId: v, page: '1' })} options={people} empty="Anyone" />
        {(hw || sw) && <TextInput label="Holder" value={f.holder} onChange={v => set({ holder: v, page: '1' })} placeholder="Employee name" />}
        <SelectInput label="Customer" value={f.clientId} onChange={v => set({ clientId: v, page: '1' })} options={(opts?.clients ?? []).map(c => ({ value: String(c.id), label: `${c.code} · ${c.name}` }))} empty="Any customer" />
        {hw && <SelectInput label="Setup step not done" value={f.missingStep} onChange={v => set({ missingStep: v, page: '1' })} options={t.options(LISTS.setupStep)} empty="Any" />}
        <SelectInput label="Renewal" value={f.renewal} onChange={v => set({ renewal: v, page: '1' })} options={WINDOWS} empty="Any" />
        <SelectInput label="Records" value={f.archived} onChange={v => set({ archived: v, page: '1' })} options={[{ value: 'true', label: 'Archived only' }]} empty="Current" />
      </div>
      <DataTable<Row> caption={title} rowKey={r => r.id} rows={q.data?.items} loading={q.isLoading} error={q.error} empty={filtered ? 'nomatch' : 'none'} sort={f.sort} onSort={s => set({ sort: s })}
        exportName={`inventory-${kind || 'all'}`} columnsKey={`inventory-list-${kind || 'all'}`}
        columns={[
          { key: 'ref', header: 'ID', sort: 'ref', priority: 'primary', render: r => <Link to={`/inventory/${r.id}`} className="mono">{r.ref}</Link> },
          { key: 'name', header: 'Asset name', sort: 'name', priority: 'primary', render: r => <><Link to={`/inventory/${r.id}`}>{r.name}</Link>{r.serialNumber && <div className="hint mono">{r.serialNumber}</div>}</> },
          ...(kind ? [] : [{ key: 'kind', header: 'Kind', render: (r: Row) => KIND_LABEL[r.kind] }]),
          { key: 'type', header: 'Type', sort: 'type', defaultHidden: !!kind, render: r => t.name(LISTS.type, r.typeCode) },
          { key: 'category', header: 'Category', sort: 'category', render: r => t.name(LISTS.category, r.categoryCode) },
          { key: 'vendor', header: 'Vendor', sort: 'vendor', render: r => r.vendor },
          { key: 'country', header: 'Country', sort: 'country', render: r => t.name(LISTS.country, r.countryCode) },
          { key: 'branch', header: 'Branch', sort: 'branch', render: r => t.name(LISTS.branch, r.branchCode) },
          { key: 'department', header: 'Beneficiary department', sort: 'department', defaultHidden: true, render: r => t.name(LISTS.department, r.beneficiaryDepartmentCode) },
          ...(hw || sw ? [{ key: 'holder', header: kind === 'Software' ? 'Seats' : 'Holder', sort: kind === 'Software' ? undefined : 'holder', render: (r: Row) => r.kind === 'Software'
            ? (r.purchasedSeats ? `${r.assignedSeats} of ${r.purchasedSeats}` : r.assignedSeats ? `${r.assignedSeats} in use` : '')
            : r.holder ?? (r.kind === 'Hardware' && r.quantity > 1 ? `${r.quantity} units` : '') }] : []),
          { key: 'technicalOwner', header: 'Technical owner', sort: 'technicalOwner', render: r => r.technicalOwner ?? (r.technicalTeam ? `Team: ${r.technicalTeam}` : <span className="muted">None</span>) },
          ...(fin ? [
            { key: 'cost', header: 'Cost', sort: 'cost', className: 'num', render: (r: Row) => r.cost != null ? <>{fmtMoney(r.cost, r.currencyCode)}<div className="hint">{FREQ_LABEL[r.billingFrequency ?? ''] ?? ''}</div></> : '' },
            { key: 'price', header: 'Price', sort: 'price', className: 'num', defaultHidden: true, render: (r: Row) => fmtMoney(r.price, r.currencyCode) }
          ] : []),
          { key: 'due', header: 'Next renewal / expiry', sort: 'due', render: r => r.dueDate ? <>{fmtDate(r.dueDate)}{r.renewalRequired && r.daysLeft != null && r.daysLeft <= 90 && <div className={r.daysLeft < 0 ? 'hint err' : 'hint'}>{r.noticeDays ? 'Notice ' : ''}{daysText(r.daysLeft)}</div>}</> : '' },
          { key: 'renewal', header: 'Renewal', defaultHidden: true, render: r => r.renewalRequired ? <Badge tone={renewalTone(r.renewalStatus)}>{RENEWAL_LABEL[r.renewalStatus] ?? r.renewalStatus}</Badge> : '' },
          { key: 'status', header: 'Status', sort: 'status', priority: 'primary', render: r => <>{r.archivedAt ? <Badge tone="neutral">Archived</Badge> : <Badge tone={statusTone(r.status)}>{STATUS_LABEL[r.status] ?? r.status}</Badge>}</> }
        ]} />
      {q.data && <Pager page={q.data.page} pageSize={q.data.pageSize} total={q.data.totalCount} onPage={p => set({ page: String(p) })} onSize={s => set({ pageSize: String(s) })} />}
    </>
  );
}
