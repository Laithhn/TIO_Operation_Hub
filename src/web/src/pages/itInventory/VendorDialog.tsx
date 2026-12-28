import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { post, put } from '../../api';
import { useForm, useRight } from '../../hooks';
import { Checkbox, Dialog, FormError, TextInput, useToast } from '../../ui/kit';
import { Button } from '@vitip/web-framework/ui';

export type Vendor = { id: number; name: string; contactPerson?: string; email?: string; phone?: string; website?: string; supportPortal?: string; notes?: string; isActive: boolean; items: number; version: string };

/** A140: who may add a vendor: the inventory settings right, or anyone who records or edits items (server: POST /inventory/vendors). */
export function useCanAddVendor(): boolean {
  const settings = useRight('InventorySettings', 'Maintain');
  const create = useRight('Inventory', 'Create');
  const edit = useRight('Inventory', 'Maintain');
  return settings || create || edit;
}

/** Add or edit a vendor. Only the name is needed; the contact details are optional and closed until asked for on a new vendor. */
export function VendorDialog({ vendor, name = '', onClose, onSaved }: { vendor?: Vendor | null; name?: string; onClose: () => void; onSaved?: (id: number) => void }) {
  const toast = useToast();
  const qc = useQueryClient();
  const [more, setMore] = useState(!!vendor);
  const f = useForm({ name: vendor?.name ?? name, contactPerson: vendor?.contactPerson ?? '', email: vendor?.email ?? '', phone: vendor?.phone ?? '', website: vendor?.website ?? '',
    supportPortal: vendor?.supportPortal ?? '', notes: vendor?.notes ?? '', isActive: vendor?.isActive ?? true });
  const v = f.values;
  const save = async () => {
    const body = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, typeof x === 'string' ? x.trim() || null : x]));
    const id = await f.submit(async () => vendor ? (await put(`/inventory/vendors/${vendor.id}`, body, vendor.version), vendor.id) : (await post<{ id: number }>('/inventory/vendors', body)).id);
    if (!id) return;
    // Only the vendor lists: refreshing everything could reload the item being edited behind this dialog.
    await Promise.all([qc.invalidateQueries({ queryKey: ['inventory-options'] }), qc.invalidateQueries({ queryKey: ['inventory-vendors'] })]);
    toast(vendor ? 'Vendor saved.' : 'Vendor added.');
    onSaved?.(id);
    onClose();
  };
  return (
    <Dialog title={vendor ? `Edit ${vendor.name}` : 'New vendor'} onClose={onClose}>
      <form noValidate onSubmit={e => { e.preventDefault(); e.stopPropagation(); if (!f.busy) void save(); }}>
        <FormError error={f.error} />
        <div className="form-grid">
          <TextInput label="Name" required wide value={v.name} onChange={x => f.set('name', x)} error={f.fieldError('name')} maxLength={150} />
          {more && <>
            <TextInput label="Contact person" value={v.contactPerson} onChange={x => f.set('contactPerson', x)} error={f.fieldError('contactPerson')} maxLength={150} />
            <TextInput label="E-mail" value={v.email} onChange={x => f.set('email', x)} error={f.fieldError('email')} maxLength={254} />
            <TextInput label="Phone" value={v.phone} onChange={x => f.set('phone', x)} error={f.fieldError('phone')} maxLength={30} />
            <TextInput label="Website" value={v.website} onChange={x => f.set('website', x)} error={f.fieldError('website')} maxLength={500} placeholder="https://" />
            <TextInput label="Support portal" value={v.supportPortal} onChange={x => f.set('supportPortal', x)} error={f.fieldError('supportPortal')} maxLength={500} placeholder="https://" />
            <TextInput label="Notes" wide multiline value={v.notes} onChange={x => f.set('notes', x)} error={f.fieldError('notes')} maxLength={2000} />
          </>}
          {vendor && <Checkbox label="Active (can be chosen on items)" checked={v.isActive} onChange={x => f.set('isActive', x)} />}
        </div>
        {!more && <p><Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => setMore(true)}>Add contact details (optional)</Button></p>}
        <div className="form-actions"><Button type="button" variant="secondary" onClick={onClose}>Cancel</Button><Button type="submit" disabled={f.busy}>{vendor ? 'Save' : 'Add vendor'}</Button></div>
      </form>
    </Dialog>
  );
}
