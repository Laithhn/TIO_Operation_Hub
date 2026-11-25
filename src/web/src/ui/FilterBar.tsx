import { useId, useState, type ReactNode } from 'react';
import { Button } from '@vitip/web-framework/ui';

export type FilterChip = { key: string; label: string; onClear: () => void };

/** A102: the filters people use most, the specialist ones under Advanced filters, and what is active as chips that can be removed one by one or together. */
export function FilterBar({ common, advanced, advancedCount = 0, chips = [], onClearAll, className }: { common: ReactNode; advanced?: ReactNode; advancedCount?: number; chips?: FilterChip[]; onClearAll?: () => void; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className={`filterbar${className ? ` ${className}` : ''}`}>
      <div className="toolbar filterbar-row">
        {common}
        {advanced && <Button variant="secondary" className="filterbar-toggle" type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)}>Advanced filters{advancedCount > 0 ? ` (${advancedCount})` : ''} <span aria-hidden="true" className="caret">{open ? '▴' : '▾'}</span></Button>}
      </div>
      {advanced && open && <div className="toolbar filterbar-row filterbar-advanced" id={id}>{advanced}</div>}
      {chips.length > 0 && <div className="filterbar-chips" role="group" aria-label="Active filters">
        <span className="flabel">Active filters</span>
        {chips.map(c => <button key={c.key} type="button" className="filter-chip" aria-label={`Remove filter ${c.label}`} onClick={c.onClear}>{c.label} <span aria-hidden="true">×</span></button>)}
        {onClearAll && <Button variant="link" size="sm" className="h-auto p-0" type="button" onClick={onClearAll}>Clear all</Button>}
      </div>}
    </div>
  );
}
