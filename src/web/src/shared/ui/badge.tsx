import type { ReactNode } from 'react';
import { Badge as FrameworkBadge, type BadgeProps } from '@vitip/web-framework/ui';

/** The hub's status tones (UX-02 vocabulary), unchanged for every page. */
export type Tone = 'good' | 'warn' | 'bad' | 'info' | 'neutral';

/** M3: tone → VITIP.ONE Badge variant (success / warning / destructive / secondary / outline). */
export const TONE_VARIANT: Record<Tone, NonNullable<BadgeProps['variant']>> = {
  good: 'success',
  warn: 'warning',
  bad: 'destructive',
  info: 'secondary',
  neutral: 'outline'
};

/** A status label on the framework Badge. The tone stays readable as text and in `data-tone` (tests, colour-blind users). */
export function ToneBadge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return <FrameworkBadge variant={TONE_VARIANT[tone]} data-tone={tone} className="whitespace-nowrap align-middle">{children}</FrameworkBadge>;
}
