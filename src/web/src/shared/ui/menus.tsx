import type { ReactNode } from 'react';
import { ChevronDown, Ellipsis } from 'lucide-react';
import { useNavigate } from 'react-router';
import { Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, IconButton } from '@vitip/web-framework/ui';
import { cn } from '@vitip/web-framework/lib';

export type MenuEntry = { label: ReactNode; to?: string; onClick?: () => void; danger?: boolean; hidden?: boolean; ariaLabel?: string };

/** The menu list renders on <body>: it must not count as a click on the table row or the dialog behind it. */
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

function Entries({ items, onPick }: { items: MenuEntry[]; onPick: (i: MenuEntry) => void }) {
  return <>{items.map((i, n) => (
    <DropdownMenuItem key={n} aria-label={i.ariaLabel} onSelect={() => onPick(i)} className={cn(i.danger && 'text-destructive focus:text-destructive')}>
      {i.label}
    </DropdownMenuItem>
  ))}</>;
}

/**
 * M3: the kit's action menu ("+ Add", "More") on the VITIP.ONE DropdownMenu (Radix): Enter/Space/Down open it, arrows move,
 * Escape closes and focus returns to the button. Same items as before; `to` navigates, `onClick` runs. Non-modal, so it works
 * inside the hub's dialogs.
 */
export function ActionMenu({ label, items, primary, align = 'right', title }: { label: ReactNode; items: MenuEntry[]; primary?: boolean; align?: 'left' | 'right'; title?: string }) {
  const nav = useNavigate();
  const shown = items.filter(i => !i.hidden);
  if (shown.length === 0) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant={primary ? 'primary' : 'outline'} size="sm" title={title}>{label}<ChevronDown aria-hidden="true" /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align === 'left' ? 'start' : 'end'} data-hub-popup onClick={stop}>
        <Entries items={shown} onPick={i => { if (i.to) void nav(i.to); else i.onClick?.(); }} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** M3: the "⋯" actions of a table row on the VITIP.ONE DropdownMenu. Opening it never opens the row itself. */
export function RowActionMenu({ what, items }: { what: string; items: MenuEntry[] }) {
  const shown = items.filter(i => !i.hidden);
  if (shown.length === 0) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild onClick={stop}>
        <IconButton variant="ghost" size="sm" aria-label={`Actions for ${what}`}><Ellipsis /></IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label={`Actions for ${what}`} data-hub-popup onClick={stop}>
        <Entries items={shown} onPick={i => i.onClick?.()} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
