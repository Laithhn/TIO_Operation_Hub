import type { ReactNode } from 'react';
import { Spinner } from '@vitip/web-framework/ui';
import { cn } from '@vitip/web-framework/lib';

export type EmptyKind = 'none' | 'nomatch' | 'restricted' | 'unknown';
export type StateKind = EmptyKind | 'error' | 'loading';

/** UX-02: Unknown, No records entered, No matching records and Access restricted are distinct states. */
export const EMPTY_TEXT: Record<EmptyKind, string> = {
  none: 'No records entered.',
  nomatch: 'No matching records. Change or clear the filters.',
  restricted: 'Access restricted. You do not have permission to see these details.',
  unknown: 'Unknown — not yet recorded.'
};

const SURFACE = 'flex items-start gap-2 rounded-md border px-4 py-3';
const KIND_CLASS: Record<Exclude<StateKind, 'loading'>, string> = {
  none: 'border-border bg-muted text-muted-foreground',
  nomatch: 'border-border bg-muted text-muted-foreground',
  unknown: 'border-border bg-muted text-muted-foreground',
  restricted: 'border-attention bg-muted text-foreground',
  error: 'border-destructive bg-muted text-foreground'
};

/** M3: the loading, empty, restricted and error states on VITIP.ONE tokens and its Spinner. Same texts and roles as before. */
export function StateBox({ kind, children }: { kind: StateKind; children?: ReactNode }) {
  if (kind === 'loading')
    return <div className={cn(SURFACE, 'border-transparent text-muted-foreground')} role="status" data-state="loading"><span aria-hidden="true" className="contents"><Spinner size={18} /></span> Loading…</div>;
  return (
    <div className={cn(SURFACE, KIND_CLASS[kind])} role={kind === 'error' ? 'alert' : undefined} data-state={kind}>
      {children ?? (kind === 'error' ? 'Something went wrong.' : EMPTY_TEXT[kind])}
    </div>
  );
}
