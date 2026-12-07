import { useQuery } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { get, post, put } from '../../api';
import { useForm, useLeaveGuard, useRefresh, useTypes } from '../../hooks';
import { Checkbox, FormError, FormSection, PageHead, Panel, QueryState, SelectInput, TextInput, useToast, type Option } from '../../ui/kit';
import { Button } from '@vitip/web-framework/ui';
import { useInventoryOptions } from './InventoryList';
import { FREQ_LABEL, FREQUENCIES, KIND_LABEL, KINDS, LISTS, STATUS_LABEL, type Item, type Kind } from './model';

const blank = {
  kind: '' as Kind | '', name: '', typeCode: '', categoryCode: '', description: '', vendorId: '', status: '', criticalityCode: '', quantity: '1', isSerialized: true,
  purchaseDate: '', activationDate: '', expirationDate: '', countryCode: '', branchCode: '', locationDetails: '',
  purchasedByUserId: '', purchasingDepartmentCode: '', businessOwnerUserId: '', businessOwnerDepartmentCode: '', beneficiaryDepartmentCode: '', beneficiaryClientId: '',
  otherBeneficiaryDepartments: [] as string[], otherBeneficiaryClientIds: [] as string[],
  technicalOwnerUserId: '', technicalTeamId: '', renewalOwnerUserId: '', productId: '', projectId: '', relatedService: '',
  cost: '', price: '', currencyCode: '', billingFrequency: '',
  renewalRequired: false, nextRenewalDate: '', renewalFrequency: '', autoRenew: false, noticeDays: '', renewalNotes: '',
  manufacturer: '', model: '', serialNumber: '', assetTag: '', specifications: '', processor: '', memory: '', storageCapacity: '', storageType: '', operatingSystem: '',
  physicalCondition: '', warrantyExpiry: '', setupSteps: [] as string[],
  publisher: '', licenseModelCode: '', licenseEdition: '', subscriptionReference: '', purchasedSeats: '', unnamedSeatsInUse: '', portalUrl: '',
  serviceType: '', accountReference: '', serverName: '', hostname: '', virtualCpu: '', publicIp: '', privateIp: '', hostingRegion: '', environmentCode: '',
  backupStatus: '', monitoringStatus: '', supportReference: '', serviceReference: '', contractReference: '', serviceUrl: '', supportContact: '', notes: ''
};
type V = typeof blank;

const s = (v?: string | number | null) => (v === null || v === undefined ? '' : String(v));
const n = (v: string) => (v.trim() === '' ? null : Number(v));
const t = (v: string) => (v.trim() === '' ? null : v.trim());

function fromItem(e: Item): V {
  return {
    ...blank, kind: e.kind, name: e.name, typeCode: e.typeCode, categoryCode: s(e.categoryCode), description: s(e.description), vendorId: s(e.vendor?.id), status: e.status,
    criticalityCode: s(e.criticalityCode), quantity: s(e.quantity), isSerialized: e.isSerialized, purchaseDate: s(e.purchaseDate), activationDate: s(e.activationDate), expirationDate: s(e.expirationDate),
    countryCode: s(e.countryCode), branchCode: s(e.branchCode), locationDetails: s(e.locationDetails), purchasedByUserId: s(e.purchasedBy?.id), purchasingDepartmentCode: s(e.purchasingDepartmentCode),
    businessOwnerUserId: s(e.businessOwner?.id), businessOwnerDepartmentCode: s(e.businessOwnerDepartmentCode), beneficiaryDepartmentCode: s(e.beneficiaryDepartmentCode),
    beneficiaryClientId: s(e.beneficiaryClient?.id), otherBeneficiaryDepartments: e.otherBeneficiaryDepartments, otherBeneficiaryClientIds: e.otherBeneficiaryClients.map(c => String(c.id)),
    technicalOwnerUserId: s(e.technicalOwner?.id), technicalTeamId: s(e.technicalTeam?.id), renewalOwnerUserId: s(e.renewalOwner?.id), productId: s(e.product?.id), projectId: s(e.project?.id),
    relatedService: s(e.relatedService), cost: s(e.cost), price: s(e.price), currencyCode: s(e.currencyCode), billingFrequency: s(e.billingFrequency),
    renewalRequired: e.renewalRequired, nextRenewalDate: s(e.nextRenewalDate), renewalFrequency: s(e.renewalFrequency), autoRenew: e.autoRenew, noticeDays: s(e.noticeDays), renewalNotes: s(e.renewalNotes),
    manufacturer: s(e.manufacturer), model: s(e.model), serialNumber: s(e.serialNumber), assetTag: s(e.assetTag), specifications: s(e.specifications), processor: s(e.processor), memory: s(e.memory),
    storageCapacity: s(e.storageCapacity), storageType: s(e.storageType), operatingSystem: s(e.operatingSystem), physicalCondition: s(e.physicalCondition), warrantyExpiry: s(e.warrantyExpiry),
    setupSteps: e.setupSteps, publisher: s(e.publisher), licenseModelCode: s(e.licenseModelCode), licenseEdition: s(e.licenseEdition), subscriptionReference: s(e.subscriptionReference),
    purchasedSeats: s(e.purchasedSeats), unnamedSeatsInUse: s(e.unnamedSeatsInUse), portalUrl: s(e.portalUrl), serviceType: s(e.serviceType), accountReference: s(e.accountReference),
    serverName: s(e.serverName), hostname: s(e.hostname), virtualCpu: s(e.virtualCpu), publicIp: s(e.publicIp), privateIp: s(e.privateIp), hostingRegion: s(e.hostingRegion),
    environmentCode: s(e.environmentCode), backupStatus: s(e.backupStatus), monitoringStatus: s(e.monitoringStatus), supportReference: s(e.supportReference),
    serviceReference: s(e.serviceReference), contractReference: s(e.contractReference), serviceUrl: s(e.serviceUrl), supportContact: s(e.supportContact), notes: s(e.notes)
  };
}

function toBody(v: V, fin: boolean) {
  return {
    name: v.name, typeCode: v.typeCode || null, categoryCode: v.categoryCode || null, description: t(v.description), vendorId: n(v.vendorId), status: v.status || null,
    criticalityCode: v.criticalityCode || null, quantity: n(v.quantity), isSerialized: v.kind === 'Hardware' ? v.isSerialized : null,
    purchaseDate: v.purchaseDate || null, activationDate: v.activationDate || null, expirationDate: v.expirationDate || null,
    countryCode: v.countryCode || null, branchCode: v.branchCode || null, locationDetails: t(v.locationDetails),
    purchasedByUserId: n(v.purchasedByUserId), purchasingDepartmentCode: v.purchasingDepartmentCode || null, businessOwnerUserId: n(v.businessOwnerUserId),
    businessOwnerDepartmentCode: v.businessOwnerDepartmentCode || null, beneficiaryDepartmentCode: v.beneficiaryDepartmentCode || null, beneficiaryClientId: n(v.beneficiaryClientId),
    otherBeneficiaryDepartments: v.otherBeneficiaryDepartments, otherBeneficiaryClientIds: v.otherBeneficiaryClientIds.map(Number),
    technicalOwnerUserId: n(v.technicalOwnerUserId), technicalTeamId: n(v.technicalTeamId), renewalOwnerUserId: n(v.renewalOwnerUserId), productId: n(v.productId), projectId: n(v.projectId),
    relatedService: t(v.relatedService),
    ...(fin ? { cost: n(v.cost), price: n(v.price), currencyCode: v.currencyCode || null, billingFrequency: v.billingFrequency || null } : {}),
    renewalRequired: v.renewalRequired, nextRenewalDate: v.nextRenewalDate || null, renewalFrequency: v.renewalFrequency || null, autoRenew: v.autoRenew, noticeDays: n(v.noticeDays), renewalNotes: t(v.renewalNotes),
    manufacturer: t(v.manufacturer), model: t(v.model), serialNumber: t(v.serialNumber), assetTag: t(v.assetTag), specifications: t(v.specifications), processor: t(v.processor), memory: t(v.memory),
    storageCapacity: t(v.storageCapacity), storageType: t(v.storageType), operatingSystem: t(v.operatingSystem), physicalCondition: t(v.physicalCondition), warrantyExpiry: v.warrantyExpiry || null,
    setupSteps: v.setupSteps, publisher: t(v.publisher), licenseModelCode: v.licenseModelCode || null, licenseEdition: t(v.licenseEdition), subscriptionReference: t(v.subscriptionReference),
    purchasedSeats: n(v.purchasedSeats), unnamedSeatsInUse: n(v.unnamedSeatsInUse), portalUrl: t(v.portalUrl), serviceType: t(v.serviceType), accountReference: t(v.accountReference),
    serverName: t(v.serverName), hostname: t(v.hostname), virtualCpu: t(v.virtualCpu), publicIp: t(v.publicIp), privateIp: t(v.privateIp), hostingRegion: t(v.hostingRegion),
    environmentCode: v.environmentCode || null, backupStatus: t(v.backupStatus), monitoringStatus: t(v.monitoringStatus), supportReference: t(v.supportReference),
    serviceReference: t(v.serviceReference), contractReference: t(v.contractReference), serviceUrl: t(v.serviceUrl), supportContact: t(v.supportContact), notes: t(v.notes)
  };
}

export function InventoryForm() {
  const { id } = useParams();
  const isNew = !id;
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const toast = useToast();
  const refresh = useRefresh();
  const types = useTypes();
  const opts = useInventoryOptions().data;
  const existing = useQuery({ queryKey: ['inventory-item', id], queryFn: () => get<Item>(`/inventory/items/${id}`), enabled: !isNew });
  const startKind = (KINDS as string[]).includes(sp.get('kind') ?? '') ? sp.get('kind') as Kind : '';
  const f = useForm<V>({ ...blank, kind: startKind });
  const e = existing.data;
  useEffect(() => { if (e) f.reset(fromItem(e)); }, [e]); // eslint-disable-line react-hooks/exhaustive-deps
  useLeaveGuard(f.dirty && !f.busy);
  const v = f.values;
  const set = <K extends keyof V>(k: K) => (x: V[K]) => f.set(k, x);
  const fin = isNew ? !!opts?.financial : !e?.financialHidden;
  const kind = v.kind as Kind | '';
  const err = f.fieldError;

  // Choosing a type fixes the kind (the type's category); a record keeps its kind.
  const typeOptions = types.all(LISTS.type).filter(x => (!x.isRetired || x.code === v.typeCode) && (isNew ? !kind || x.category === kind : x.category === kind)).map(x => ({ value: x.code, label: x.label }));
  const pickType = (code: string) => {
    const k = (types.category(LISTS.type, code) ?? '') as Kind | '';
    f.setValues(p => ({ ...p, typeCode: code, kind: k || p.kind, categoryCode: k && k !== p.kind ? '' : p.categoryCode, status: k && k !== p.kind ? '' : p.status }));
  };
  useEffect(() => {
    if (isNew && kind && !v.typeCode) { const first = types.all(LISTS.type).find(x => x.category === kind && !x.isRetired); if (first) f.set('typeCode', first.code); }
  }, [kind, types.all(LISTS.type).length]); // eslint-disable-line react-hooks/exhaustive-deps
  const categoryOptions = types.all(LISTS.category).filter(x => x.category === kind && (!x.isRetired || x.code === v.categoryCode)).map(x => ({ value: x.code, label: x.label }));
  const statusOptions = (kind ? opts?.statuses[kind] ?? [] : []).filter(x => x !== 'Assigned' || v.status === 'Assigned').map(x => ({ value: x, label: STATUS_LABEL[x] ?? x }));
  const people: Option[] = (opts?.people ?? []).map(p => ({ value: String(p.id), label: p.name }));
  const keep = (o: Option[], value: string, name?: string) => (value && !o.some(x => x.value === value) ? [{ value, label: name ?? `#${value}` }, ...o] : o);
  const peopleFor = (value: string, name?: string) => keep(people, value, name ? `${name} (inactive)` : undefined);
  const teams = keep((opts?.teams ?? []).map(x => ({ value: String(x.id), label: x.name })), v.technicalTeamId, e?.technicalTeam?.name);
  const vendors = keep((opts?.vendors ?? []).filter(x => x.isActive || String(x.id) === v.vendorId).map(x => ({ value: String(x.id), label: x.name })), v.vendorId, e?.vendor?.name);
  const clients = (opts?.clients ?? []).map(c => ({ value: String(c.id), label: `${c.code} · ${c.name}` }));
  const departments = types.options(LISTS.department);
  const hw = kind === 'Hardware', sw = kind === 'Software', cl = kind === 'Cloud', sv = kind === 'Service';

  const save = async () => {
    const body = toBody(v, fin);
    const r = await f.submit(async () => isNew ? (await post<{ id: number }>('/inventory/items', body)).id : (await put(`/inventory/items/${id}`, body, e!.version), Number(id)));
    if (r) { toast(isNew ? 'Inventory item recorded.' : 'Inventory item saved.'); refresh(); nav(`/inventory/${r}`); }
  };

  return (
    <QueryState q={isNew ? { isLoading: false, error: null } : existing}>
      <PageHead title={isNew ? `New ${kind ? KIND_LABEL[kind].toLowerCase() : 'inventory'} item` : `Edit ${e?.ref ?? ''}`}
        crumbs={[{ to: '/inventory', label: 'Inventory' }, ...(e ? [{ to: `/inventory/${e.id}`, label: e.ref }] : [])]}
        sub="Only the asset name, type and category are required. Fields that do not apply to this kind of item are not shown." />
      <Panel>
        <FormError error={f.error} />
        <FormSection title="Item">
          {isNew && <SelectInput label="Kind" required value={kind} onChange={x => f.setValues(p => ({ ...p, kind: x as Kind, typeCode: '', categoryCode: '', status: '' }))} options={KINDS.map(k => ({ value: k, label: KIND_LABEL[k] }))} empty="— Select —" />}
          <TextInput label="Asset name" required wide value={v.name} onChange={set('name')} error={err('name')} maxLength={200} placeholder={hw ? 'Dell Latitude 5440' : sw ? 'Microsoft 365 E3' : cl ? 'Production VDC server' : 'Internet line — head office'} />
          <SelectInput label="Type" required value={v.typeCode} onChange={pickType} options={typeOptions} error={err('typeCode')} hint={!isNew ? 'A record keeps its kind; choose a type of the same kind.' : undefined} />
          <SelectInput label="Category" required value={v.categoryCode} onChange={set('categoryCode')} options={categoryOptions} error={err('categoryCode')} disabled={!kind} hint="Categories are configured under Administration → Configuration." />
          <SelectInput label="Status" value={v.status} onChange={set('status')} options={statusOptions} error={err('status')} empty={isNew ? `Default (${hw ? 'Available' : 'Active'})` : null} disabled={!kind}
            hint={hw ? 'Assigned is set by Assign on the item page.' : undefined} />
          <SelectInput label="Vendor / provider" value={v.vendorId} onChange={set('vendorId')} options={vendors} error={err('vendorId')} empty="None" hint="Vendors are kept under Inventory → Settings." />
          <SelectInput label="Criticality" value={v.criticalityCode} onChange={set('criticalityCode')} options={types.options(LISTS.criticality, v.criticalityCode)} empty="Not set" />
          {hw && <Checkbox label="Individually tracked (one record per device, with a serial number)" checked={v.isSerialized} onChange={x => f.setValues(p => ({ ...p, isSerialized: x, quantity: x ? '1' : p.quantity }))} />}
          {(!hw || !v.isSerialized) && <TextInput label="Quantity" type="number" value={v.quantity} onChange={set('quantity')} error={err('quantity')} hint={hw ? 'For consumables and accessories tracked by count.' : undefined} />}
          <TextInput label="Description" wide multiline value={v.description} onChange={set('description')} error={err('description')} maxLength={4000} />
        </FormSection>

        {hw && <FormSection title="Hardware">
          <TextInput label="Manufacturer" value={v.manufacturer} onChange={set('manufacturer')} error={err('manufacturer')} maxLength={150} />
          <TextInput label="Model" value={v.model} onChange={set('model')} error={err('model')} maxLength={150} />
          <TextInput label="Serial number / service tag" value={v.serialNumber} onChange={set('serialNumber')} error={err('serialNumber')} maxLength={100} />
          <TextInput label="Asset tag" value={v.assetTag} onChange={set('assetTag')} error={err('assetTag')} maxLength={100} />
          <TextInput label="Processor" value={v.processor} onChange={set('processor')} error={err('processor')} maxLength={150} />
          <TextInput label="RAM" value={v.memory} onChange={set('memory')} error={err('memory')} maxLength={50} placeholder="16 GB" />
          <TextInput label="Storage" value={v.storageCapacity} onChange={set('storageCapacity')} error={err('storageCapacity')} maxLength={150} placeholder="512 GB" />
          <TextInput label="Storage type" value={v.storageType} onChange={set('storageType')} error={err('storageType')} maxLength={50} placeholder="SSD" />
          <TextInput label="Operating system" value={v.operatingSystem} onChange={set('operatingSystem')} error={err('operatingSystem')} maxLength={150} />
          <TextInput label="Physical condition" value={v.physicalCondition} onChange={set('physicalCondition')} error={err('physicalCondition')} maxLength={200} placeholder="New, good, damaged screen…" />
          <TextInput label="Warranty expiry" type="date" value={v.warrantyExpiry} onChange={set('warrantyExpiry')} error={err('warrantyExpiry')} />
          <TextInput label="Other specifications" wide multiline value={v.specifications} onChange={set('specifications')} error={err('specifications')} maxLength={2000} />
          <fieldset className="field wide flex flex-col gap-1.5">
            <legend className="font-semibold">Setup checklist</legend>
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>{types.options(LISTS.setupStep, null).concat(v.setupSteps.filter(c => !types.options(LISTS.setupStep).some(o => o.value === c)).map(c => ({ value: c, label: types.name(LISTS.setupStep, c) }))).map(o =>
              <Checkbox key={o.value} label={o.label} checked={v.setupSteps.includes(o.value)} onChange={x => f.set('setupSteps', x ? [...v.setupSteps, o.value] : v.setupSteps.filter(c => c !== o.value))} />)}</div>
            {err('setupSteps') && <p className="text-attention-high">{err('setupSteps')}</p>}
          </fieldset>
        </FormSection>}

        {sw && <FormSection title="Software and license">
          <TextInput label="Publisher" value={v.publisher} onChange={set('publisher')} error={err('publisher')} maxLength={150} />
          <SelectInput label="License model" value={v.licenseModelCode} onChange={set('licenseModelCode')} options={types.options(LISTS.licenseModel, v.licenseModelCode)} error={err('licenseModelCode')} empty="Not set"
            hint="Enterprise licenses have no seat limit." />
          <TextInput label="Edition / plan" value={v.licenseEdition} onChange={set('licenseEdition')} error={err('licenseEdition')} maxLength={150} />
          <TextInput label="Subscription / license reference" value={v.subscriptionReference} onChange={set('subscriptionReference')} error={err('subscriptionReference')} maxLength={150} />
          <TextInput label="Purchased seats" type="number" value={v.purchasedSeats} onChange={set('purchasedSeats')} error={err('purchasedSeats')} />
          <TextInput label="Seats in use without a named user" type="number" value={v.unnamedSeatsInUse} onChange={set('unnamedSeatsInUse')} error={err('unnamedSeatsInUse')}
            hint="Shared or service accounts. Named users are assigned on the item page." />
          <TextInput label="Admin portal" value={v.portalUrl} onChange={set('portalUrl')} error={err('portalUrl')} maxLength={500} placeholder="https://" />
        </FormSection>}

        {cl && <FormSection title="Cloud and hosting">
          <TextInput label="Service type" value={v.serviceType} onChange={set('serviceType')} error={err('serviceType')} maxLength={150} placeholder="IaaS virtual server, VDC, object storage…" />
          <TextInput label="Account / subscription reference" value={v.accountReference} onChange={set('accountReference')} error={err('accountReference')} maxLength={150} />
          <TextInput label="Server name" value={v.serverName} onChange={set('serverName')} error={err('serverName')} maxLength={150} />
          <TextInput label="Hostname" value={v.hostname} onChange={set('hostname')} error={err('hostname')} maxLength={255} />
          <TextInput label="CPU / vCPU" value={v.virtualCpu} onChange={set('virtualCpu')} error={err('virtualCpu')} maxLength={50} placeholder="8 vCPU" />
          <TextInput label="RAM" value={v.memory} onChange={set('memory')} error={err('memory')} maxLength={50} placeholder="16 GB" />
          <TextInput label="Storage" value={v.storageCapacity} onChange={set('storageCapacity')} error={err('storageCapacity')} maxLength={150} placeholder="400 GB general + 100 GB SSD" />
          <TextInput label="Operating system" value={v.operatingSystem} onChange={set('operatingSystem')} error={err('operatingSystem')} maxLength={150} />
          <TextInput label="Public IP" value={v.publicIp} onChange={set('publicIp')} error={err('publicIp')} maxLength={64} />
          <TextInput label="Private IP" value={v.privateIp} onChange={set('privateIp')} error={err('privateIp')} maxLength={64} />
          <TextInput label="Region / data center" value={v.hostingRegion} onChange={set('hostingRegion')} error={err('hostingRegion')} maxLength={150} />
          <SelectInput label="Environment" value={v.environmentCode} onChange={set('environmentCode')} options={types.options(LISTS.environment, v.environmentCode)} error={err('environmentCode')} empty="Not set" />
          <TextInput label="Backup" value={v.backupStatus} onChange={set('backupStatus')} error={err('backupStatus')} maxLength={150} placeholder="Daily, 14 days" />
          <TextInput label="Monitoring" value={v.monitoringStatus} onChange={set('monitoringStatus')} error={err('monitoringStatus')} maxLength={150} />
          <TextInput label="Contract / proposal reference" value={v.contractReference} onChange={set('contractReference')} error={err('contractReference')} maxLength={150} />
          <TextInput label="Support reference" value={v.supportReference} onChange={set('supportReference')} error={err('supportReference')} maxLength={150} />
          <TextInput label="Support contact" value={v.supportContact} onChange={set('supportContact')} error={err('supportContact')} maxLength={300} />
          <TextInput label="Console / portal" value={v.portalUrl} onChange={set('portalUrl')} error={err('portalUrl')} maxLength={500} placeholder="https://" />
          <TextInput label="Other specifications" wide multiline value={v.specifications} onChange={set('specifications')} error={err('specifications')} maxLength={2000} />
        </FormSection>}

        {sv && <FormSection title="Service">
          <TextInput label="Service reference / account number" value={v.serviceReference} onChange={set('serviceReference')} error={err('serviceReference')} maxLength={150} />
          <TextInput label="Contract reference" value={v.contractReference} onChange={set('contractReference')} error={err('contractReference')} maxLength={150} />
          <TextInput label="Service address" value={v.serviceUrl} onChange={set('serviceUrl')} error={err('serviceUrl')} maxLength={500} placeholder="https://" />
          <TextInput label="Support reference" value={v.supportReference} onChange={set('supportReference')} error={err('supportReference')} maxLength={150} />
          <TextInput label="Support contact" value={v.supportContact} onChange={set('supportContact')} error={err('supportContact')} maxLength={300} />
        </FormSection>}

        <FormSection title="Dates and location">
          <TextInput label="Purchase date" type="date" value={v.purchaseDate} onChange={set('purchaseDate')} error={err('purchaseDate')} />
          <TextInput label="Activation / start date" type="date" value={v.activationDate} onChange={set('activationDate')} error={err('activationDate')} />
          <TextInput label="Expiration / end date" type="date" value={v.expirationDate} onChange={set('expirationDate')} error={err('expirationDate')} />
          <SelectInput label="Country" value={v.countryCode} onChange={set('countryCode')} options={types.options(LISTS.country, v.countryCode)} error={err('countryCode')} empty="Not recorded" />
          <SelectInput label="Branch" value={v.branchCode} onChange={set('branchCode')} options={types.options(LISTS.branch, v.branchCode)} error={err('branchCode')} empty="Not recorded" />
          <TextInput label="Location details" value={v.locationDetails} onChange={set('locationDetails')} error={err('locationDetails')} maxLength={500} placeholder="Building, floor, room, rack…" />
        </FormSection>

        <FormSection title="Ownership" hint="Each role is separate: who bought it, who owns it for the business, who benefits, who supports it and who renews it.">
          <SelectInput label="Purchased by" value={v.purchasedByUserId} onChange={set('purchasedByUserId')} options={peopleFor(v.purchasedByUserId, e?.purchasedBy?.name)} error={err('purchasedByUserId')} empty="Not recorded" />
          <SelectInput label="Purchasing department" value={v.purchasingDepartmentCode} onChange={set('purchasingDepartmentCode')} options={types.options(LISTS.department, v.purchasingDepartmentCode)} empty="Not recorded" />
          <SelectInput label="Business owner" value={v.businessOwnerUserId} onChange={set('businessOwnerUserId')} options={peopleFor(v.businessOwnerUserId, e?.businessOwner?.name)} error={err('businessOwnerUserId')} empty="Not recorded" />
          <SelectInput label="Business owner department" value={v.businessOwnerDepartmentCode} onChange={set('businessOwnerDepartmentCode')} options={types.options(LISTS.department, v.businessOwnerDepartmentCode)} empty="Not recorded" />
          <SelectInput label="Beneficiary department" value={v.beneficiaryDepartmentCode} onChange={set('beneficiaryDepartmentCode')} options={types.options(LISTS.department, v.beneficiaryDepartmentCode)} empty="Not recorded" />
          <SelectInput label="Beneficiary customer" value={v.beneficiaryClientId} onChange={set('beneficiaryClientId')} options={keep(clients, v.beneficiaryClientId, e?.beneficiaryClient ? `${e.beneficiaryClient.code} · ${e.beneficiaryClient.name}` : undefined)} error={err('beneficiaryClientId')} empty="None" />
          <fieldset className="field wide flex flex-col gap-1.5">
            <legend className="font-semibold">Other beneficiary departments</legend>
            <div className="grid gap-2" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))' }}>{departments.filter(d => d.value !== v.beneficiaryDepartmentCode).map(d =>
              <Checkbox key={d.value} label={d.label} checked={v.otherBeneficiaryDepartments.includes(d.value)} onChange={x => f.set('otherBeneficiaryDepartments', x ? [...v.otherBeneficiaryDepartments, d.value] : v.otherBeneficiaryDepartments.filter(c => c !== d.value))} />)}</div>
          </fieldset>
          <SelectInput label="Add another beneficiary customer" value="" onChange={x => x && !v.otherBeneficiaryClientIds.includes(x) && f.set('otherBeneficiaryClientIds', [...v.otherBeneficiaryClientIds, x])}
            options={clients.filter(c => c.value !== v.beneficiaryClientId && !v.otherBeneficiaryClientIds.includes(c.value))} empty="— Add —" error={err('otherBeneficiaryClientIds')}
            hint={v.otherBeneficiaryClientIds.length ? <span>{v.otherBeneficiaryClientIds.map(c => <button key={c} type="button" className="chip" onClick={() => f.set('otherBeneficiaryClientIds', v.otherBeneficiaryClientIds.filter(x => x !== c))} aria-label={`Remove ${clients.find(o => o.value === c)?.label ?? c}`}>{clients.find(o => o.value === c)?.label ?? `#${c}`} ✕</button>)}</span> : 'For a service shared by several customers.'} />
          <SelectInput label="Technical owner" value={v.technicalOwnerUserId} onChange={set('technicalOwnerUserId')} options={peopleFor(v.technicalOwnerUserId, e?.technicalOwner?.name)} error={err('technicalOwnerUserId')} empty="None" />
          <SelectInput label="Technical team" value={v.technicalTeamId} onChange={set('technicalTeamId')} options={teams} error={err('technicalTeamId')} empty="None" hint="When there is no technical owner, the team lead and manager receive renewal reminders." />
          <SelectInput label="Related product" value={v.productId} onChange={set('productId')} options={keep((opts?.products ?? []).map(p => ({ value: String(p.id), label: `${p.code} · ${p.name}` })), v.productId, e?.product ? `${e.product.code} · ${e.product.name}` : undefined)} error={err('productId')} empty="None" />
          <SelectInput label="Related project" value={v.projectId} onChange={set('projectId')} options={keep((opts?.projects ?? []).map(p => ({ value: String(p.id), label: `${p.code} · ${p.name}` })), v.projectId, e?.project ? `${e.project.code} · ${e.project.name}` : undefined)} error={err('projectId')} empty="None" />
          <TextInput label="Related application or service" value={v.relatedService} onChange={set('relatedService')} error={err('relatedService')} maxLength={200} />
        </FormSection>

        {fin ? <FormSection title="Cost and price" hint="Informational amounts per billing period, in the recorded currency. Amounts in different currencies are never added together; this is not accounting.">
          <TextInput label="Cost" type="number" value={v.cost} onChange={set('cost')} error={err('cost')} hint="What TIO pays." />
          <TextInput label="Price" type="number" value={v.price} onChange={set('price')} error={err('price')} hint="What the customer is charged, if anything." />
          <SelectInput label="Currency" value={v.currencyCode} onChange={set('currencyCode')} options={types.options(LISTS.currency, v.currencyCode)} error={err('currencyCode')} empty="— Select —" />
          <SelectInput label="Billing frequency" value={v.billingFrequency} onChange={set('billingFrequency')} options={FREQUENCIES.map(x => ({ value: x, label: FREQ_LABEL[x] }))} error={err('billingFrequency')} empty="— Select —" />
        </FormSection> : <FormSection title="Cost and price"><p className="muted">Cost and price are visible only with the Inventory financial right. Saving keeps the recorded amounts.</p></FormSection>}

        <FormSection title="Renewal">
          <Checkbox label="Needs renewal tracking (reminders and the Renewals page)" checked={v.renewalRequired} onChange={set('renewalRequired')} />
          {v.renewalRequired && <>
            <TextInput label="Next renewal date" type="date" value={v.nextRenewalDate} onChange={set('nextRenewalDate')} error={err('nextRenewalDate')} hint={`Leave empty to use the expiration date${hw ? ' or warranty expiry' : ''}.`} />
            <SelectInput label="Renewal frequency" value={v.renewalFrequency} onChange={set('renewalFrequency')} options={FREQUENCIES.filter(x => x !== 'OneTime').map(x => ({ value: x, label: FREQ_LABEL[x] }))} empty="Not set" />
            <SelectInput label="Renewal owner" required value={v.renewalOwnerUserId} onChange={set('renewalOwnerUserId')} options={peopleFor(v.renewalOwnerUserId, e?.renewalOwner?.name)} error={err('renewalOwnerUserId')} empty="— Select —" />
            <TextInput label="Cancellation notice (days)" type="number" value={v.noticeDays} onChange={set('noticeDays')} error={err('noticeDays')}
              hint="If the provider needs written notice before the end date, reminders count down to the notice deadline instead." />
            <Checkbox label="Renews automatically unless cancelled" checked={v.autoRenew} onChange={set('autoRenew')} />
            <TextInput label="Renewal notes" wide multiline value={v.renewalNotes} onChange={set('renewalNotes')} error={err('renewalNotes')} maxLength={2000} />
          </>}
        </FormSection>

        <FormSection title="Notes">
          <TextInput label="Notes" wide multiline value={v.notes} onChange={set('notes')} error={err('notes')} maxLength={4000} />
        </FormSection>
        <div className="form-actions"><Button variant="secondary" onClick={() => nav(-1)}>Cancel</Button><Button disabled={f.busy || !kind} onClick={save}>{isNew ? 'Record item' : 'Save item'}</Button></div>
      </Panel>
    </QueryState>
  );
}
