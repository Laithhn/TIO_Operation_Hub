import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { get } from '../../api';
import { fmtDate, fmtDateTime, fmtMoney } from '../../format';
import { useTypes } from '../../hooks';
import { ActionDialog, type ActionField } from '../../ui/pickers';
import { Badge, DataTable, Menu, PageHead, Panel, Person, QueryState, Restricted, StateMessage, Tabs, type MenuItem } from '../../ui/kit';
import { FactColumns, FactList, KeyFacts, RecordLayout, SideSection, type Fact } from '../../ui/recordView';
import './inventory.css';
import { Button } from '@vitip/web-framework/ui';
import { AttachmentsWorkspace } from '../attachments/AttachmentsWorkspace';
import { Changes } from '../common';
import { useInventoryOptions } from './InventoryList';
import { daysText, FREQ_LABEL, KIND_LABEL, LISTS, PATH_OF, RENEWAL_LABEL, renewalTone, STATUS_LABEL, statusTone, type Item } from './model';

const today = () => new Date().toISOString().slice(0, 10);
const present = (items: [ReactNode, ReactNode][]) => items.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== false);

export function InventoryDetail() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ['inventory-item', id], queryFn: () => get<Item>(`/inventory/items/${id}`) });
  const t = useTypes();
  const opts = useInventoryOptions().data;
  const [tab, setTab] = useState('overview');
  const [dialog, setDialog] = useState<string | null>(null);
  const [returning, setReturning] = useState<number | null>(null);
  const e = q.data;
  const close = () => { setDialog(null); setReturning(null); };
  const people = (opts?.people ?? []).map(p => ({ value: String(p.id), label: p.name }));
  const holderFields: ActionField[] = [
    { name: 'userId', label: 'Hub user', kind: 'select', options: people, hint: 'Choose a hub user, or type the name of someone without a hub account below.' },
    { name: 'holderName', label: 'Or the holder’s name', hint: 'For employees without a hub account.' },
    { name: 'on', label: 'Date', kind: 'date', required: true }
  ];
  const locationFields: ActionField[] = [
    { name: 'countryCode', label: 'Move to country (optional)', kind: 'select', options: t.options(LISTS.country) },
    { name: 'branchCode', label: 'Move to branch (optional)', kind: 'select', options: t.options(LISTS.branch) },
    { name: 'locationDetails', label: 'Location details (optional)' }
  ];
  const holderBody = (v: Record<string, string>) => ({
    userId: v.userId ? Number(v.userId) : null, holderName: v.holderName || null, on: v.on || null, notes: v.notes || null, condition: v.condition || null,
    countryCode: v.countryCode || null, branchCode: v.branchCode || null, locationDetails: v.locationDetails || null, updateLocation: !!(v.countryCode || v.branchCode || v.locationDetails)
  });
  return (
    <QueryState q={q}>{e && (() => {
      const hw = e.kind === 'Hardware', sw = e.kind === 'Software', cl = e.kind === 'Cloud';
      const p = e.permissions;
      const open = e.assignments.filter(a => a.open);
      const money = (n?: number) => fmtMoney(n, e.currencyCode);
      const tabs = [
        { key: 'overview', label: 'Details' },
        ...(hw || sw ? [{ key: 'ownership', label: `${sw ? 'Seats' : 'Assignments'}${e.assignments.length ? ` (${e.assignments.length})` : ''}` }] : []),
        { key: 'renewals', label: `Renewals${e.renewals.length ? ` (${e.renewals.length})` : ''}` }, { key: 'documents', label: 'Documents' }, ...(p.canHistory ? [{ key: 'activity', label: 'Activity' }] : [])
      ];
      // Redesign (8 Dec 2026): one main action in view, the rest under More; the few facts that matter in one band;
      // the details split into the item's own facts (main) and people, renewal and cost (side panel). Empty fields are not shown.
      const primary = p.canReturn && hw && open[0] ? { label: 'Return', run: () => setReturning(open[0].id) }
        : p.canAssign ? { label: sw ? 'Assign seat' : 'Assign', run: () => setDialog('assign') }
          : p.canRenew && e.renewalRequired && e.daysLeft != null && e.daysLeft <= 90 ? { label: 'Renew', run: () => setDialog('renew') } : null;
      const more: MenuItem[] = [
        { label: sw ? 'Assign seat' : 'Assign', onClick: () => setDialog('assign'), hidden: !p.canAssign || primary?.label.startsWith('Assign') },
        { label: 'Reassign', onClick: () => setDialog('reassign'), hidden: !p.canReassign },
        { label: 'Renew', onClick: () => setDialog('renew'), hidden: !p.canRenew || primary?.label === 'Renew' },
        { label: 'Renewal decision', onClick: () => setDialog('renewal-status'), hidden: !p.canRenew },
        { label: 'Change status', onClick: () => setDialog('status'), hidden: !p.canEdit },
        { label: 'Archive', onClick: () => setDialog('archive'), hidden: !p.canArchive, danger: true },
        { label: 'Restore', onClick: () => setDialog('restore'), hidden: !p.canRestore }
      ];
      const location = [t.name(LISTS.country, e.countryCode), t.name(LISTS.branch, e.branchCode)].filter(Boolean).join(' · ');
      const link = (url?: string) => url ? <a href={url} target="_blank" rel="noreferrer noopener">{url}</a> : null;
      const urgent = e.renewalRequired && e.daysLeft != null && e.daysLeft <= 30;
      const keyFacts = [
        hw ? { label: 'Held by', value: e.holder ?? (e.quantity > 1 ? `${e.quantity} units` : <span className="muted">Nobody</span>), meta: e.holder ? undefined : STATUS_LABEL[e.status] }
          : sw ? { label: 'Seats in use', value: e.purchasedSeats != null ? `${e.assignedSeats} of ${e.purchasedSeats}` : String(e.assignedSeats), meta: e.availableSeats != null ? `${e.availableSeats} available` : e.licenseModelCode === 'Enterprise' ? 'Unlimited' : undefined, tone: e.availableSeats != null && e.availableSeats <= 0 ? 'bad' as const : undefined }
            : cl ? { label: 'Host', value: e.hostname || e.serverName || e.serviceType || <span className="muted">Not recorded</span>, meta: t.name(LISTS.environment, e.environmentCode) || undefined }
              : { label: 'Vendor / provider', value: e.vendor?.name ?? <span className="muted">Not recorded</span> },
        { label: 'Location', value: location || <span className="muted">Not recorded</span>, meta: e.locationDetails },
        { label: e.renewalRequired ? (e.noticeDeadline ? 'Cancellation notice by' : 'Next renewal') : hw ? 'Warranty until' : 'Ends', value: (e.renewalRequired ? fmtDate(e.actionDate ?? e.dueDate) : hw ? fmtDate(e.warrantyExpiry) : fmtDate(e.expirationDate)) || <span className="muted">Not recorded</span>,
          meta: e.renewalRequired && e.daysLeft != null ? daysText(e.daysLeft) : undefined, tone: e.renewalRequired && e.daysLeft != null && e.daysLeft < 0 ? 'bad' as const : urgent ? 'warn' as const : undefined },
        { label: 'Technical owner', value: e.technicalOwner ? <Person u={e.technicalOwner} /> : e.technicalTeam?.name ?? <span className="muted">None</span>, meta: e.technicalOwner && e.technicalTeam ? e.technicalTeam.name : undefined },
        ...(!e.financialHidden && e.cost != null ? [{ label: 'Cost', value: money(e.cost), meta: FREQ_LABEL[e.billingFrequency ?? ''] }] : [])
      ];
      const technical: Fact[] = (hw ? [
        ['Manufacturer', e.manufacturer], ['Model', e.model], ['Serial number', e.serialNumber ? <span className="mono">{e.serialNumber}</span> : null], ['Asset tag', e.assetTag],
        ['Processor', e.processor], ['RAM', e.memory], ['Storage', [e.storageCapacity, e.storageType].filter(Boolean).join(' · ')], ['Operating system', e.operatingSystem],
        ['Physical condition', e.physicalCondition], ['Warranty expiry', fmtDate(e.warrantyExpiry)]
      ] : sw ? [
        ['Publisher', e.publisher], ['License model', t.name(LISTS.licenseModel, e.licenseModelCode)], ['Edition / plan', e.licenseEdition], ['Subscription reference', e.subscriptionReference],
        ['Purchased seats', e.purchasedSeats != null ? String(e.purchasedSeats) : null], ['Named users', e.namedSeats ? String(e.namedSeats) : null], ['Seats in use without a named user', e.unnamedSeatsInUse ? String(e.unnamedSeatsInUse) : null],
        ['Available seats', e.availableSeats != null ? <span className={e.availableSeats <= 0 ? 'err' : ''}>{e.availableSeats}</span> : null], ['Admin portal', link(e.portalUrl)]
      ] : cl ? [
        ['Service type', e.serviceType], ['Account / subscription', e.accountReference], ['Server name', e.serverName], ['Hostname', e.hostname], ['CPU / vCPU', e.virtualCpu], ['RAM', e.memory],
        ['Storage', e.storageCapacity], ['Operating system', e.operatingSystem], ['Public IP', e.publicIp], ['Private IP', e.privateIp], ['Region / data center', e.hostingRegion],
        ['Environment', t.name(LISTS.environment, e.environmentCode)], ['Backup', e.backupStatus], ['Monitoring', e.monitoringStatus], ['Console / portal', link(e.portalUrl)]
      ] : [
        ['Service reference', e.serviceReference], ['Service address', link(e.serviceUrl)]
      ]) as Fact[];
      const general = present([
        ['Type', t.name(LISTS.type, e.typeCode)], ['Category', t.name(LISTS.category, e.categoryCode)], ['Criticality', t.name(LISTS.criticality, e.criticalityCode)],
        ['Quantity', e.quantity > 1 ? String(e.quantity) : null], ['Purchase date', fmtDate(e.purchaseDate)], ['Activation / start', fmtDate(e.activationDate)],
        ['Expiration / end', fmtDate(e.expirationDate)], ['Contract / proposal', e.contractReference], ['Support reference', e.supportReference], ['Support contact', e.supportContact]
      ]) as Fact[];
      const people = present([
        ['Technical owner', e.technicalOwner ? <Person u={e.technicalOwner} /> : null], ['Technical team', e.technicalTeam ? <Link to={`/teams/${e.technicalTeam.id}`}>{e.technicalTeam.name}</Link> : null],
        ['Business owner', e.businessOwner ? <><Person u={e.businessOwner} />{e.businessOwnerDepartmentCode && <div className="hint">{t.name(LISTS.department, e.businessOwnerDepartmentCode)}</div>}</> : null],
        ['Purchased by', e.purchasedBy || e.purchasingDepartmentCode ? <>{e.purchasedBy && <Person u={e.purchasedBy} />}{e.purchasingDepartmentCode && <div className="hint">{t.name(LISTS.department, e.purchasingDepartmentCode)}</div>}</> : null]
      ]) as Fact[];
      const servesDepartments = [e.beneficiaryDepartmentCode, ...e.otherBeneficiaryDepartments].filter(Boolean).map(d => t.name(LISTS.department, d)).join(', ');
      const servesCustomers = [e.beneficiaryClient, ...e.otherBeneficiaryClients].filter(Boolean).map(c => `${c!.code} · ${c!.name}`).join(', ');
      const links = present([
        ['Departments', servesDepartments], ['Customers', servesCustomers],
        ['Product', e.product ? <Link to={`/products/${e.product.id}`}>{e.product.code} · {e.product.name}</Link> : null],
        ['Project', e.project ? <Link to={`/projects/${e.project.id}`}>{e.project.code} · {e.project.name}</Link> : null],
        ['Application or service', e.relatedService]
      ]) as Fact[];
      const presentTechnical = present(technical as [ReactNode, ReactNode][]) as Fact[];
      return (<>
        <PageHead title={e.name} crumbs={[{ to: '/inventory/overview', label: 'Inventory' }, { to: `/inventory/${PATH_OF[e.kind]}`, label: KIND_LABEL[e.kind] }, { label: e.ref }]}
          sub={<>{e.archivedAt ? <Badge tone="neutral">Archived</Badge> : <Badge tone={statusTone(e.status)}>{STATUS_LABEL[e.status] ?? e.status}</Badge>}
            {' '}<span className="mono">{e.ref}</span> · {t.name(LISTS.type, e.typeCode)}
            {e.renewalRequired && e.renewalStatus !== 'Upcoming' && <> · <Badge tone={renewalTone(e.renewalStatus)}>{RENEWAL_LABEL[e.renewalStatus]}</Badge></>}</>}
          actions={<>
            {primary && <Button onClick={primary.run}>{primary.label}</Button>}
            {p.canEdit && <Button asChild variant="secondary"><Link to={`/inventory/${e.id}/edit`}>Edit</Link></Button>}
            <Menu label="More" items={more} />
          </>} />
        {e.archivedAt && <Panel><StateMessage kind="none">Archived {fmtDateTime(e.archivedAt)}{e.archiveReason ? `: ${e.archiveReason}` : ''}. Restore it to change it.</StateMessage></Panel>}
        <KeyFacts label="Key facts" items={keyFacts} />
        <RecordLayout asideLabel="People, renewal and cost" main={<>
          <Tabs tabs={tabs} value={tab} onChange={setTab} />

          {tab === 'overview' && <Panel>
            {presentTechnical.length > 0 && <><h3 className="inv-h">{hw ? 'Device' : sw ? 'License' : cl ? 'Cloud service' : 'Service'}</h3><FactColumns columns={2} items={presentTechnical} /></>}
            {hw && <><h3 className="inv-h">Setup checklist</h3><SetupChecklist done={e.setupSteps} /></>}
            <h3 className="inv-h">General</h3><FactColumns columns={2} items={general} />
            {e.description && <><h3 className="inv-h">Description</h3><p className="inv-text">{e.description}</p></>}
            {e.specifications && <><h3 className="inv-h">Other specifications</h3><p className="inv-text">{e.specifications}</p></>}
            {e.notes && <><h3 className="inv-h">Notes</h3><p className="inv-text">{e.notes}</p></>}
          </Panel>}

          {tab === 'ownership' && (hw || sw) && <Panel title={sw ? 'Seat assignments' : 'Assignment history'} pad={false}>
            <DataTable rowKey={a => a.id} rows={e.assignments} tools={false} empty="none" emptyMessage={hw && !e.isSerialized ? 'Items tracked by quantity are not assigned to people.' : 'Not assigned yet.'} columns={[
              { key: 'holder', header: 'Holder', render: a => <>{a.holder}{!a.holderIsUser && <div className="hint">Not a hub user</div>}</> },
              { key: 'on', header: 'Assigned', render: a => <>{fmtDate(a.assignedOn)}{a.assignedBy && <div className="hint">by {a.assignedBy}</div>}</> },
              { key: 'ret', header: 'Returned', render: a => a.open ? <Badge tone="good">Current</Badge> : <>{fmtDate(a.returnedOn)}{a.returnedBy && <div className="hint">by {a.returnedBy}</div>}</> },
              { key: 'cond', header: 'Condition on return', render: a => a.conditionOnReturn },
              { key: 'notes', header: 'Notes', render: a => a.notes ? <span style={{ whiteSpace: 'pre-wrap' }}>{a.notes}</span> : '' },
              { key: 'act', header: '', className: 'row-actions', render: a => a.open && p.canReturn ? <Button size="sm" variant="secondary" onClick={() => setReturning(a.id)}>Return</Button> : null }
            ]} />
          </Panel>}
        {tab === 'renewals' && <Panel title="Renewal history" pad={false}>
          <DataTable rowKey={r => r.id} rows={e.renewals} tools={false} empty="none" emptyMessage={e.renewalRequired ? 'Not renewed in the hub yet. Use Renew to record a renewal.' : 'Renewal is not tracked for this item.'} columns={[
            { key: 'at', header: 'Renewed', render: r => <>{fmtDateTime(r.renewedAt)}{r.renewedBy && <div className="hint">by {r.renewedBy}</div>}</> },
            { key: 'prev', header: 'Previous end', render: r => fmtDate(r.previousExpiration) },
            { key: 'new', header: 'New period', render: r => <>{r.newStart ? `${fmtDate(r.newStart)} – ` : ''}{fmtDate(r.newExpiration)}</> },
            { key: 'next', header: 'Next renewal', render: r => fmtDate(r.newNextRenewal) },
            ...(e.financialHidden ? [] : [
              { key: 'cost', header: 'Cost (before → after)', render: (r: Item['renewals'][number]) => r.previousCost == null && r.newCost == null ? '' : `${fmtMoney(r.previousCost, r.currencyCode) || '—'} → ${fmtMoney(r.newCost, r.currencyCode) || '—'}` },
              { key: 'price', header: 'Price (before → after)', render: (r: Item['renewals'][number]) => r.previousPrice == null && r.newPrice == null ? '' : `${fmtMoney(r.previousPrice, r.currencyCode) || '—'} → ${fmtMoney(r.newPrice, r.currencyCode) || '—'}` }
            ]),
            { key: 'notes', header: 'Notes', render: r => r.notes ? <span style={{ whiteSpace: 'pre-wrap' }}>{r.notes}</span> : '' }
          ]} />
        </Panel>}

        {tab === 'documents' && <AttachmentsWorkspace recordType="InventoryItem" recordId={e.id} title="Invoices, contracts, proposals, license certificates and other files" />}
        {tab === 'activity' && <InventoryActivity id={e.id} />}
        </>} aside={<>
          <SideSection id="inv-people" title="People">
            {people.length ? <FactList items={people} /> : <StateMessage kind="none">No owners recorded.</StateMessage>}
          </SideSection>
          <SideSection id="inv-renewal" title="Renewal" note={e.renewalRequired ? RENEWAL_LABEL[e.renewalStatus] : 'Not tracked'}>
            {!e.renewalRequired ? <StateMessage kind="none">Renewal is not tracked for this item.</StateMessage>
              : <FactList items={present([
                ['Status', <Badge tone={renewalTone(e.renewalStatus)}>{RENEWAL_LABEL[e.renewalStatus]}</Badge>],
                ['Renews / ends', e.dueDate ? fmtDate(e.dueDate) : null],
                ['Cancellation notice', e.noticeDays ? <>{e.noticeDays} days · by <b>{fmtDate(e.noticeDeadline)}</b></> : null],
                ['Frequency', FREQ_LABEL[e.renewalFrequency ?? '']], ['Renews automatically', e.autoRenew ? 'Yes, unless cancelled' : 'No'],
                ['Renewal owner', <Person u={e.renewalOwner} gap="Not assigned" />], ['Notes', e.renewalNotes ? <span style={{ whiteSpace: 'pre-wrap' }}>{e.renewalNotes}</span> : null]
              ]) as Fact[]} />}
          </SideSection>
          <SideSection id="inv-cost" title="Cost and price" defaultOpen={false}>
            {e.financialHidden ? <Restricted need="Cost and price need the Inventory financial right." />
              : e.cost == null && e.price == null ? <StateMessage kind="none">No cost or price recorded.</StateMessage>
                : <><FactList items={present([['Cost', money(e.cost)], ['Price', money(e.price)], ['Billing', FREQ_LABEL[e.billingFrequency ?? '']]]) as Fact[]} />
                  <p className="hint">Informational amounts per billing period; not accounting or invoicing.</p></>}
          </SideSection>
          {e.vendor && <SideSection id="inv-vendor" title="Vendor" defaultOpen={false} note={e.vendor.name}>
            <FactList items={present([['Name', e.vendor.name], ['Contact', e.vendor.contactPerson], ['E-mail', e.vendor.email], ['Phone', e.vendor.phone], ['Website', e.vendor.website], ['Support portal', e.vendor.supportPortal]]) as Fact[]} />
          </SideSection>}
          {links.length > 0 && <SideSection id="inv-serves" title="Serves and relates to" defaultOpen={false}>
            <FactList items={links} />
          </SideSection>}
          <SideSection id="inv-record" title="Record" defaultOpen={false}>
            <FactList items={present([
              ['Recorded', <>{fmtDateTime(e.createdAt)}{e.createdBy ? ` by ${e.createdBy}` : ''}</>], ['Last changed', e.updatedAt ? <>{fmtDateTime(e.updatedAt)}{e.updatedBy ? ` by ${e.updatedBy}` : ''}</> : null]
            ]) as Fact[]} />
          </SideSection>
        </>} />

        {dialog === 'assign' && <ActionDialog title={sw ? 'Assign a seat' : 'Assign'} path={`/inventory/items/${e.id}/assign`} onClose={close} submitLabel="Assign"
          intro={sw ? `${e.availableSeats != null ? `${e.availableSeats} seat${e.availableSeats === 1 ? '' : 's'} available.` : ''}` : 'The item becomes Assigned and the holder is recorded in its history.'}
          initial={{ on: today() }} fields={[...holderFields, ...(hw ? locationFields : []), { name: 'notes', label: 'Notes', kind: 'textarea' }]} transform={holderBody} />}
        {dialog === 'reassign' && <ActionDialog title="Reassign" path={`/inventory/items/${e.id}/reassign`} onClose={close} submitLabel="Reassign"
          intro={`Returns the item from ${e.holder ?? 'the current holder'} and gives it to the new holder on the same date.`}
          initial={{ on: today() }} fields={[...holderFields, { name: 'condition', label: 'Condition at handover' }, ...locationFields, { name: 'notes', label: 'Notes', kind: 'textarea' }]} transform={holderBody} />}
        {returning !== null && <ActionDialog title="Return" path={`/inventory/items/${e.id}/assignments/${returning}/return`} onClose={close} submitLabel="Record return"
          initial={{ on: today(), status: 'Available' }}
          fields={[{ name: 'on', label: 'Returned on', kind: 'date', required: true }, { name: 'condition', label: 'Condition on return' },
            ...(hw ? [{ name: 'status', label: 'Status after the return', kind: 'select' as const, required: true, options: e.statuses.filter(s => !['Assigned', 'Planned', 'Ordered'].includes(s)).map(s => ({ value: s, label: STATUS_LABEL[s] ?? s })) }] : []),
            { name: 'notes', label: 'Notes', kind: 'textarea' }]}
          transform={v => ({ on: v.on || null, condition: v.condition || null, notes: v.notes || null, status: v.status || null })} />}
        {dialog === 'renew' && <ActionDialog title="Renew" path={`/inventory/items/${e.id}/renew`} onClose={close} submitLabel="Record renewal"
          intro={<>Records the renewal with the previous and new dates{e.financialHidden ? '' : ' and amounts'}. Attach the invoice or confirmation under Documents. Current end: <b>{fmtDate(e.dueDate) || 'not recorded'}</b>.</>}
          fields={[{ name: 'newStart', label: 'New period starts', kind: 'date' }, { name: 'newExpiration', label: 'New expiration date', kind: 'date', required: true },
            { name: 'nextRenewal', label: 'Next renewal date', kind: 'date', hint: 'Leave empty to use the new expiration date.' },
            ...(e.financialHidden ? [] : [{ name: 'cost', label: `New cost${e.currencyCode ? ` (${e.currencyCode})` : ''}`, hint: 'Leave empty to keep the current cost.' }, { name: 'price', label: `New price${e.currencyCode ? ` (${e.currencyCode})` : ''}`, hint: 'Leave empty to keep the current price.' }]),
            { name: 'notes', label: 'Notes', kind: 'textarea' }]}
          transform={v => ({ newStart: v.newStart || null, newExpiration: v.newExpiration || null, nextRenewal: v.nextRenewal || null, cost: v.cost ? Number(v.cost) : null, price: v.price ? Number(v.price) : null, notes: v.notes || null })} />}
        {dialog === 'renewal-status' && <ActionDialog title="Renewal decision" path={`/inventory/items/${e.id}/renewal-status`} onClose={close} submitLabel="Save decision"
          intro="Not renewing and Cancelled stop the reminders. Use Renew to record an actual renewal."
          initial={{ status: e.storedRenewalStatus === 'NotApplicable' ? 'Upcoming' : e.storedRenewalStatus }}
          fields={[{ name: 'status', label: 'Decision', kind: 'select', required: true, options: ['Upcoming', 'PendingRenewal', 'Renewed', 'NotRenewing', 'Cancelled'].map(s => ({ value: s, label: RENEWAL_LABEL[s] })) },
            { name: 'note', label: 'Note', kind: 'textarea' }]} transform={v => ({ status: v.status, note: v.note || null })} />}
        {dialog === 'status' && <ActionDialog title="Change status" path={`/inventory/items/${e.id}/status`} onClose={close} submitLabel="Change status"
          intro={e.holder && hw ? 'The item has a holder: return it first, or choose Under maintenance.' : undefined} initial={{ status: e.status === 'Assigned' ? '' : e.status }}
          fields={[{ name: 'status', label: 'New status', kind: 'select', required: true, options: e.statuses.map(s => ({ value: s, label: STATUS_LABEL[s] ?? s })) }, { name: 'note', label: 'Reason', kind: 'textarea' }]}
          transform={v => ({ status: v.status, note: v.note || null })} />}
        {dialog === 'archive' && <ActionDialog title="Archive" danger path={`/inventory/items/${e.id}/archive`} onClose={close} submitLabel="Archive"
          intro="Archived items leave the lists, reports and reminders but keep their history. Return the item from its holders first."
          fields={[{ name: 'reason', label: 'Reason', kind: 'textarea', required: true }]} />}
        {dialog === 'restore' && <ActionDialog title="Restore" path={`/inventory/items/${e.id}/restore`} onClose={close} submitLabel="Restore" fields={[]} />}
      </>);
    })()}</QueryState>
  );
}

function SetupChecklist({ done }: { done: string[] }) {
  const t = useTypes();
  const steps = t.all(LISTS.setupStep).filter(s => !s.isRetired || done.includes(s.code));
  if (steps.length === 0) return <span className="muted">No setup steps configured.</span>;
  return <span>{steps.map(s => <Badge key={s.code} tone={done.includes(s.code) ? 'good' : 'neutral'}>{done.includes(s.code) ? '✓ ' : ''}{s.label}</Badge>)}
    <span className="muted"> {steps.filter(s => done.includes(s.code)).length} of {steps.length} done</span></span>;
}

type ActivityRow = { id: number; at: string; userName?: string; action: string; entityType: string; entityLabel?: string; reason?: string; changes?: string };
const ENTITY_LABEL: Record<string, string> = { InventoryItem: 'Item', InventoryAssignment: 'Assignment', InventoryRenewal: 'Renewal', InventoryBeneficiary: 'Beneficiary', Attachment: 'Document' };

function InventoryActivity({ id }: { id: number }) {
  const q = useQuery({ queryKey: ['inventory-activity', id], queryFn: () => get<ActivityRow[]>(`/inventory/items/${id}/activity`) });
  return (
    <Panel title="Activity" pad={false}>
      <DataTable rowKey={r => r.id} rows={q.data} loading={q.isLoading} error={q.error} empty="none" columns={[
        { key: 'at', header: 'When', render: r => fmtDateTime(r.at) },
        { key: 'who', header: 'By', render: r => r.userName ?? 'system' },
        { key: 'what', header: 'What', render: r => <>{r.action} · {ENTITY_LABEL[r.entityType] ?? r.entityType}{r.entityLabel && <div className="hint">{r.entityLabel}</div>}</> },
        { key: 'reason', header: 'Reason', render: r => r.reason },
        { key: 'changes', header: 'Changes (before → after)', render: r => <Changes json={r.changes} /> }
      ]} />
    </Panel>
  );
}
