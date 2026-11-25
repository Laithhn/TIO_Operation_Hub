import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@vitip/web-framework/ui';
import { cn } from '@vitip/web-framework/lib';

/** Popups of the legacy kit that render on <body> but belong to the dialog's controls (searchable selects, row menus). */
const KIT_POPUPS = '.select-search, .menu-list, [data-hub-popup]';

/**
 * M3: the hub's dialog on the VITIP.ONE Dialog surface (Radix). Same API as before: open while rendered, `onClose` ends it;
 * Escape and a click on the backdrop close it, focus moves in on open and back to the opener on close.
 *
 * Non-modal on purpose (with the hub's own backdrop): a modal Radix dialog makes everything outside its content inert and traps
 * focus, which would break the kit popups that render on <body> (the A118 searchable select's filter box, row menus). The old
 * kit dialog did not trap focus either. The body keeps the legacy form classes (`legacy-page`) until the forms are migrated.
 */
export function ModalDialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <Dialog open modal={false} onOpenChange={open => { if (!open) onClose(); }}>
      {createPortal(<div className="fixed inset-0 z-50 bg-black/50" aria-hidden="true" data-hub-backdrop />, document.body)}
      <DialogContent
        aria-modal="true"
        aria-describedby={undefined}
        className={cn('max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden', wide ? 'max-w-4xl' : 'max-w-xl')}
        onInteractOutside={e => { if ((e.target as HTMLElement | null)?.closest?.(KIT_POPUPS)) e.preventDefault(); }}
        // A kit list open over the dialog (A118 searchable select, a menu) closes first on Escape; Radix hears Escape on the document
        // before the list does, so the dialog leaves it to the list.
        onEscapeKeyDown={e => { if (document.querySelector(KIT_POPUPS)) e.preventDefault(); }}
      >
        <DialogHeader className="pe-8">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <div className="legacy-page -mx-6 min-h-0 overflow-auto px-6 pb-1">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
