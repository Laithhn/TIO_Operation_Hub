import { useId, type ReactNode } from 'react';
import { Checkbox as FrameworkCheckbox, inputVariants } from '@vitip/web-framework/ui';
import { cn } from '@vitip/web-framework/lib';

/**
 * M3: the hub's form fields on VITIP.ONE field styles: the framework input look (`inputVariants`), an attention-high message
 * for an invalid entry and the framework check box. The API, ids, labels and aria wiring are unchanged; `field` / `wide`
 * stay on the wrapper because the legacy form grids place fields by them. Selects stay native <select> elements, so the
 * A118 searchable list keeps working on them.
 */
type FieldProps = { label: ReactNode; required?: boolean; error?: string; hint?: ReactNode; wide?: boolean; children: (id: string, describedBy?: string) => ReactNode };

export function FormRow({ label, required, error, hint, wide, children }: FieldProps) {
  const id = useId();
  const desc = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cn('field flex min-w-0 flex-col gap-1.5', wide && 'wide')} data-invalid={error ? true : undefined}>
      <label htmlFor={id} className={cn('font-semibold', error && 'text-attention-high')}>
        {label}{required && <span aria-hidden="true" className="text-attention-high"> *</span>}
      </label>
      {children(id, desc)}
      {error ? <p className="text-attention-high" id={`${id}-err`}>{error}</p> : hint ? <p className="text-muted-foreground" id={`${id}-hint`}>{hint}</p> : null}
    </div>
  );
}

/** The framework input look for native controls (input, textarea, select). */
export const controlClass = (multiline = false) => cn(inputVariants({ uiSize: 'md' }), 'bg-background', multiline && 'h-auto min-h-24 py-2');

export function TextField({ label, value, onChange, required, error, hint, wide, multiline, type = 'text', placeholder, maxLength, disabled, list }: {
  label: ReactNode; value: string | null | undefined; onChange: (v: string) => void; required?: boolean; error?: string; hint?: ReactNode; wide?: boolean;
  multiline?: boolean; type?: string; placeholder?: string; maxLength?: number; disabled?: boolean; list?: string;
}) {
  return (
    <FormRow label={label} required={required} error={error} hint={hint} wide={wide}>
      {(id, d) => multiline
        ? <textarea id={id} className={controlClass(true)} value={value ?? ''} onChange={e => onChange(e.target.value)} aria-describedby={d} aria-invalid={!!error} required={required} maxLength={maxLength} placeholder={placeholder} disabled={disabled} />
        : <input id={id} className={controlClass()} type={type} value={value ?? ''} onChange={e => onChange(e.target.value)} aria-describedby={d} aria-invalid={!!error} required={required} maxLength={maxLength} placeholder={placeholder} disabled={disabled} list={list} />}
    </FormRow>
  );
}

export type Option = { value: string; label: string };
export function SelectField({ label, value, onChange, options, required, error, hint, wide, empty = '— Select —', disabled }: {
  label: ReactNode; value: string | number | null | undefined; onChange: (v: string) => void; options: Option[]; required?: boolean; error?: string; hint?: ReactNode;
  wide?: boolean; empty?: string | null; disabled?: boolean;
}) {
  return (
    <FormRow label={label} required={required} error={error} hint={hint} wide={wide}>
      {(id, d) => (
        <select id={id} className={controlClass()} value={value ?? ''} onChange={e => onChange(e.target.value)} aria-describedby={d} aria-invalid={!!error} required={required} disabled={disabled}>
          {empty !== null && <option value="">{empty}</option>}
          {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </FormRow>
  );
}

export function CheckField({ label, checked, onChange, hint, disabled }: { label: ReactNode; checked: boolean; onChange: (v: boolean) => void; hint?: string; disabled?: boolean }) {
  return (
    <div className="field flex flex-col gap-1">
      <label className="inline-flex cursor-pointer items-center gap-2">
        <FrameworkCheckbox checked={checked} onCheckedChange={onChange} disabled={disabled} /> <span>{label}</span>
      </label>
      {hint && <p className="text-muted-foreground">{hint}</p>}
    </div>
  );
}
