import type { ReactNode } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@vitip/web-framework/ui';

/**
 * M3: a panel hung from a table toolbar button (the Filter and Columns panels, GUI-04) on the VITIP.ONE Popover (Radix). It
 * stays inside the viewport and flips above the button when there is more room there, scrolls its body and keeps its action
 * row in view; focus moves in on opening and back to the button on Escape or a click beside it. It replaces the
 * VtWebGuiFramework Card the kit hung there before; the panel's content is unchanged.
 */
export function ToolbarPopover({ open, onOpenChange, trigger, label, width, actions, children }: {
  open: boolean; onOpenChange: (open: boolean) => void; trigger: ReactNode; label: string; width: number;
  actions: (close: () => void) => ReactNode; children: ReactNode;
}) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent
        align="end"
        // Clear of the framework footer at the bottom of the screen (--layout-footer-height, 2rem), so Clear and Close stay usable (GUI-04).
        collisionPadding={{ top: 8, right: 8, left: 8, bottom: 40 }}
        data-hub-popup
        style={{ width: `min(${width}px, calc(100vw - 16px))`, maxHeight: 'var(--radix-popover-content-available-height)' }}
        className="flex flex-col gap-3 p-3"
        // The A118 searchable list of a select inside the panel renders on <body>: picking from it is not a click beside the panel.
        onInteractOutside={e => { if ((e.target as HTMLElement | null)?.closest?.('.select-search')) e.preventDefault(); }}
      >
        <div role="group" aria-label={label} className="legacy-page flex min-h-0 flex-1 flex-col gap-3">
          <div className="min-h-0 flex-1 overflow-auto">{children}</div>
          <div className="flex shrink-0 flex-wrap justify-end gap-2">{actions(() => onOpenChange(false))}</div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
