import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { ApiError, get, upload } from '../../api';
import { fmtDate } from '../../format';
import { useRefresh, useRight, useTypes } from '../../hooks';
import { Badge, DataTable, FormError, PageHead, Panel, QueryState, SelectInput, StateMessage, useToast } from '../../ui/kit';
import { Button } from '@vitip/web-framework/ui';
import { configCrumbs } from '../../configRegistry';
import { useInventoryOptions } from './InventoryList';
import { useCanAddVendor, VendorDialog, type Vendor } from './VendorDialog';
import { LISTS, STATUS_LABEL } from './model';

type PreviewRow = {
  sheet: string; line: number; action: 'create' | 'skip' | 'error'; name?: string; serialNumber?: string; model?: string; holder?: string; holderUserId?: number;
  countryCode?: string; branchCode?: string; status: string; assignedOn?: string; setupSteps: string[]; errors: string[]; notes: string[];
};
type Preview = { file: string; total: number; create: number; skip: number; errors: number; holders: number; matchedUsers: number; canAssign: boolean; sheets: { name: string; rows: number }[]; rows: PreviewRow[] };

/** A130: import a hardware register (for example a laptop sheet) from Excel: preview, then import the valid rows in one step. */
export function InventoryImport() {
  const t = useTypes();
  const opts = useInventoryOptions().data;
  const toast = useToast();
  const refresh = useRefresh();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ created: number; skipped: number; errors: number } | null>(null);
  const [filter, setFilter] = useState('');
  const canAddVendor = useCanAddVendor();
  const [newVendor, setNewVendor] = useState<string | null>(null); // the name typed in the vendor list; null = closed
  const [o, setO] = useState({ typeCode: '', categoryCode: 'Laptop', countryCode: '', branchCode: '', purchasingDepartmentCode: '', technicalOwnerUserId: '', technicalTeamId: '', vendorId: '' });
  const hwTypes = t.all(LISTS.type).filter(x => x.category === 'Hardware' && !x.isRetired).map(x => ({ value: x.code, label: x.label }));
  const hwCategories = t.all(LISTS.category).filter(x => x.category === 'Hardware' && !x.isRetired).map(x => ({ value: x.code, label: x.label }));
  const form = () => {
    const fd = new FormData();
    fd.append('file', file!);
    Object.entries(o).forEach(([k, v]) => v && fd.append(k, v));
    return fd;
  };
  const run = async (final: boolean) => {
    if (!file) return;
    setBusy(true); setError(null);
    try {
      if (final) {
        const r = await upload<{ created: number; skipped: number; errors: number }>('/inventory/import', form());
        setDone(r); setPreview(null); toast(`${r.created} item(s) imported.`); refresh();
      } else { setPreview(await upload<Preview>('/inventory/import/preview', form())); setDone(null); }
    } catch (e) { setError(e instanceof ApiError ? e : new ApiError(0, { title: 'The request failed.' })); }
    finally { setBusy(false); }
  };
  const set = (k: keyof typeof o) => (v: string) => { setO(p => ({ ...p, [k]: v })); setPreview(null); };
  const rows = (preview?.rows ?? []).filter(r => !filter || r.action === filter);
  return (
    <>
      {newVendor !== null && <VendorDialog name={newVendor} onClose={() => setNewVendor(null)} onSaved={x => set('vendorId')(String(x))} />}
      <PageHead title="Import hardware" crumbs={[{ to: '/inventory', label: 'Inventory' }, { label: 'Import' }]}
        sub="Load a hardware register from Excel (.xlsx), such as a laptop list with holder, subsidiary, model, specification, serial, setup checklist, deployment date and remarks. Preview first: nothing is saved until you import." />
      <Panel title="1. Workbook and defaults">
        <FormError error={error} />
        <div className="form-grid">
          <div className="field wide flex flex-col gap-1.5">
            <label htmlFor="inv-import-file" className="font-semibold">Excel workbook (.xlsx)</label>
            <input id="inv-import-file" type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={e => { setFile(e.target.files?.[0] ?? null); setPreview(null); setDone(null); }} />
            <p className="text-muted-foreground">Recognised columns include First name, Last name, Initial, Subsidiary, Laptop model / Model, Processor, Memory, HDD, HDD type, OS, Serial / Service tag, Asset tag, Location, Deployment date, Remarks, and one column per setup step. Every sheet with such a header row is read; rows whose serial number is already recorded are skipped.</p>
          </div>
          <SelectInput label="Type" value={o.typeCode} onChange={set('typeCode')} options={hwTypes} empty="Default hardware type" />
          <SelectInput label="Category" required value={o.categoryCode} onChange={set('categoryCode')} options={hwCategories} empty="— Select —" />
          <SelectInput label="Default country" value={o.countryCode} onChange={set('countryCode')} options={t.options(LISTS.country)} empty="From the sheet" hint="Used when a row has no subsidiary or location." />
          <SelectInput label="Default branch" value={o.branchCode} onChange={set('branchCode')} options={t.options(LISTS.branch)} empty="From the sheet" />
          <SelectInput label="Purchasing department" value={o.purchasingDepartmentCode} onChange={set('purchasingDepartmentCode')} options={t.options(LISTS.department)} empty="Not recorded" />
          <SelectInput label="Vendor" value={o.vendorId} onChange={set('vendorId')} options={(opts?.vendors ?? []).filter(v => v.isActive).map(v => ({ value: String(v.id), label: v.name }))} empty="None"
            onAdd={canAddVendor ? setNewVendor : undefined} addLabel="vendor" />
          <SelectInput label="Technical owner" value={o.technicalOwnerUserId} onChange={set('technicalOwnerUserId')} options={(opts?.people ?? []).map(p => ({ value: String(p.id), label: p.name }))} empty="None" />
          <SelectInput label="Technical team" value={o.technicalTeamId} onChange={set('technicalTeamId')} options={(opts?.teams ?? []).map(x => ({ value: String(x.id), label: x.name }))} empty="None" />
        </div>
        <div className="form-actions"><Button disabled={!file || busy || !o.categoryCode} onClick={() => run(false)}>{busy && !preview ? 'Reading…' : 'Preview'}</Button></div>
      </Panel>
      {done && <Panel title="Imported"><StateMessage kind="none">{done.created} item(s) created, {done.skipped} skipped (already recorded), {done.errors} row(s) with errors not imported. <Link to="/inventory/hardware">Open the hardware list</Link>.</StateMessage></Panel>}
      {preview && <Panel title={`2. Preview of ${preview.file}`} actions={<Button disabled={busy || preview.create === 0 || (preview.holders > 0 && !preview.canAssign)} onClick={() => run(true)}>Import {preview.create} item(s)</Button>}>
        <p>
          <Badge tone="good">{preview.create} to create</Badge> <Badge tone="neutral">{preview.skip} already recorded</Badge> <Badge tone={preview.errors ? 'bad' : 'neutral'}>{preview.errors} with errors</Badge>
          {' '}· {preview.holders} with a holder ({preview.matchedUsers} matched to hub users, the others recorded by name) · sheets: {preview.sheets.map(s => `${s.name} (${s.rows})`).join(', ')}
        </p>
        {preview.holders > 0 && !preview.canAssign && <p className="err">Assigning holders needs the Inventory assign right (Coordinate). Ask an administrator, or remove the holder columns.</p>}
        <div className="toolbar"><SelectInput label="Show" value={filter} onChange={setFilter} options={[{ value: 'create', label: 'To create' }, { value: 'skip', label: 'Already recorded' }, { value: 'error', label: 'With errors' }]} empty="All rows" /></div>
        <DataTable<PreviewRow> rowKey={r => `${r.sheet}-${r.line}`} rows={rows} exportName="inventory-import-preview" empty="none" columns={[
          { key: 'row', header: 'Row', render: r => <span className="nowrap">{r.sheet} · {r.line}</span> },
          { key: 'action', header: 'Result', priority: 'primary', render: r => <Badge tone={r.action === 'create' ? 'good' : r.action === 'skip' ? 'neutral' : 'bad'}>{r.action === 'create' ? 'Create' : r.action === 'skip' ? 'Skip' : 'Error'}</Badge> },
          { key: 'serial', header: 'Serial', priority: 'primary', render: r => <span className="mono">{r.serialNumber}</span> },
          { key: 'model', header: 'Model', render: r => r.model },
          { key: 'holder', header: 'Holder', render: r => r.holder ? <>{r.holder}{r.holderUserId ? <div className="hint">Hub user</div> : null}</> : '' },
          { key: 'place', header: 'Country / branch', render: r => [t.name(LISTS.country, r.countryCode), t.name(LISTS.branch, r.branchCode)].filter(Boolean).join(' · ') },
          { key: 'status', header: 'Status', render: r => STATUS_LABEL[r.holder && r.status === 'Available' ? 'Assigned' : r.status] ?? r.status },
          { key: 'on', header: 'Assigned on', render: r => fmtDate(r.assignedOn) },
          { key: 'steps', header: 'Setup steps', render: r => r.setupSteps.length ? `${r.setupSteps.length} done` : '' },
          { key: 'msg', header: 'Messages', render: r => <>{r.errors.map((m, i) => <div key={`e${i}`} className="err">{m}</div>)}{r.notes.map((m, i) => <div key={`n${i}`} className="hint">{m}</div>)}</> }
        ]} />
      </Panel>}
    </>
  );
}

const CONFIG: { slug: string; title: string; about: string }[] = [
  { slug: 'inventory-types', title: 'Inventory types', about: 'Hardware, Software & Licenses, Cloud Hosting & Infrastructure, Other IT Services — each belongs to a kind.' },
  { slug: 'inventory-categories', title: 'Categories', about: 'Laptop, Server, Microsoft 365, VPS, Internet line… each belongs to a kind.' },
  { slug: 'inventory-countries', title: 'Countries', about: 'Countries where items are located.' },
  { slug: 'inventory-branches', title: 'Branches', about: 'Branches and offices.' },
  { slug: 'departments', title: 'Departments', about: 'Purchasing, owning and beneficiary departments.' },
  { slug: 'inventory-criticality', title: 'Criticality', about: 'Business criticality levels.' },
  { slug: 'inventory-environments', title: 'Environments', about: 'Production, UAT, development… for cloud items.' },
  { slug: 'license-models', title: 'License models', about: 'Per user, per device, concurrent, enterprise, subscription…' },
  { slug: 'setup-steps', title: 'Setup checklist steps', about: 'Steps done when preparing a device (EXO migration, O365, VPN, MFA…).' }
];

/** A140: the vendors in one place: add, filter and edit. Shown on Inventory → Settings and Administration → Configuration. */
function VendorsPanel() {
  const canEdit = useRight('InventorySettings', 'Maintain');
  const canAdd = useCanAddVendor();
  const q = useQuery({ queryKey: ['inventory-vendors'], queryFn: () => get<Vendor[]>('/inventory/vendors') });
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [adding, setAdding] = useState(false);
  return (
    <>
      <QueryState q={q}>
        <Panel title="Vendors and providers" pad={false} actions={canAdd && <Button size="sm" onClick={() => setAdding(true)}>+ New vendor</Button>}>
          <DataTable<Vendor> rowKey={v => v.id} rows={q.data} empty="none" emptyMessage="No vendors recorded yet." columns={[
            { key: 'name', header: 'Vendor', priority: 'primary', render: v => <><b>{v.name}</b>{!v.isActive && <> <Badge tone="neutral">Inactive</Badge></>}</> },
            { key: 'contact', header: 'Contact', render: v => [v.contactPerson, v.email, v.phone].filter(Boolean).join(' · ') },
            { key: 'web', header: 'Website / support', render: v => <>{v.website && <a href={v.website} target="_blank" rel="noreferrer noopener">{v.website}</a>}{v.supportPortal && <div className="hint">{v.supportPortal}</div>}</> },
            { key: 'items', header: 'Items', className: 'num', render: v => v.items ? <Link to={`/inventory/items?vendorId=${v.id}`}>{v.items}</Link> : '0' },
            { key: 'act', header: '', className: 'row-actions', render: v => canEdit ? <Button size="sm" variant="secondary" onClick={() => setEditing(v)}>Edit</Button> : null }
          ]} />
        </Panel>
      </QueryState>
      {(editing || adding) && <VendorDialog vendor={editing} onClose={() => { setEditing(null); setAdding(false); }} />}
    </>
  );
}

/** Administration → Configuration → Inventory → Vendors and providers. */
export function InventoryVendorsConfig() {
  return (
    <>
      <PageHead title="Vendors and providers" crumbs={configCrumbs('inventory-vendors')}
        sub="Companies that supply inventory items and services. Only the name is needed. A vendor can also be added from the Vendor / provider list while recording an item." />
      <VendorsPanel />
    </>
  );
}

export function InventorySettings() {
  const canConfig = useRight('AdminConfig', 'View');
  return (
    <>
      <PageHead title="Inventory settings" crumbs={[{ to: '/inventory', label: 'Inventory' }, { label: 'Settings' }]}
        sub="Vendors and providers are kept here. Choice lists are configuration lists under Administration → Configuration; renewal reminder days are an administration setting (Inventory.ReminderDays)." />
      <VendorsPanel />
      <Panel title="Configuration lists">
        <ul className="m-0 flex list-none flex-col gap-3 p-0">{CONFIG.map(c => <li key={c.slug}>{canConfig ? <Link to={`/admin/config/${c.slug}`}><b>{c.title}</b></Link> : <b>{c.title}</b>}<div className="hint">{c.about}</div></li>)}</ul>
        {!canConfig && <p className="hint">Changing these lists needs the administration configuration right.</p>}
      </Panel>
    </>
  );
}
