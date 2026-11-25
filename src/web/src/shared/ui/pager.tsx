import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@vitip/web-framework/ui';
import { controlClass } from './fields';
import { cn } from '@vitip/web-framework/lib';

export const PAGE_SIZES = [15, 25, 50, 100];

/** The range text: "26 - 50 of 120". */
export function pageRange(page: number, pageSize: number, total: number) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return { from, to, last: Math.max(1, Math.ceil(total / pageSize)) };
}

/** M3: table paging on VITIP.ONE buttons. Same API as before; an empty list says so without paging controls (A105). */
export function PageControls({ page, pageSize, total, onPage, onSize }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; onSize: (s: number) => void }) {
  if (total === 0) return <nav className="flex items-center px-4 py-2 text-muted-foreground" aria-label="Pagination"><span>0 records</span></nav>;
  const { from, to, last } = pageRange(page, pageSize, total);
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-2" aria-label="Pagination">
      <span className="text-muted-foreground">{total} record{total === 1 ? '' : 's'}</span>
      <span className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-2">Items per page
          <select data-native-select className={cn(controlClass(), 'h-8 w-auto py-0')} value={pageSize} onChange={e => onSize(Number(e.target.value))}>
            {PAGE_SIZES.map(n => <option key={n}>{n}</option>)}
          </select>
        </label>
        <Button variant="outline" size="sm" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page"><ChevronLeft />Prev</Button>
        <span className="tabular-nums">{from} - {to} of {total}</span>
        <Button variant="outline" size="sm" onClick={() => onPage(page + 1)} disabled={page >= last} aria-label="Next page">Next<ChevronRight /></Button>
      </span>
    </nav>
  );
}
