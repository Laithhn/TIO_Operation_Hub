import { useTranslation } from 'react-i18next'
import { getLanguage } from './languages'

/** Whether the active language is RTL - for the rare case a component needs this directly (e.g.
 * to flip a Radix `side`/`align` prop, which is physical and does not auto-flip with `dir` the
 * way logical CSS properties do). Most components should prefer logical Tailwind classes
 * (ps/pe/start/end) instead, which flip for free - reach for this only when a library prop
 * genuinely needs an explicit side. */
export function useIsRtl(): boolean {
  const { i18n } = useTranslation()
  return getLanguage(i18n.language)?.isRtl ?? false
}
