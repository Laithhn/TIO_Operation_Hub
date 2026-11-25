import type { ReactNode } from 'react';
import { Tabs, TabsList, TabsTrigger } from '@vitip/web-framework/ui';

/**
 * M3: the hub's tab row on the VITIP.ONE Tabs (Radix): tablist semantics, aria-selected and arrow-key navigation. Controlled,
 * same API as before; the page renders the selected tab's content itself.
 */
export function TabRow({ tabs, value, onChange }: { tabs: { key: string; label: ReactNode }[]; value: string; onChange: (k: string) => void }) {
  return (
    <Tabs value={value} onValueChange={onChange} className="mb-3">
      <TabsList className="justify-start">
        {tabs.map(t => <TabsTrigger key={t.key} value={t.key}>{t.label}</TabsTrigger>)}
      </TabsList>
    </Tabs>
  );
}
