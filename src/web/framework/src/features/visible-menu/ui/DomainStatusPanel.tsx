import type { CSSProperties } from 'react'
import { useTranslation } from 'react-i18next'
import { Info, LayoutGrid, Lock, OctagonAlert, TriangleAlert, type LucideIcon } from 'lucide-react'
import type { MenuNode } from '@/entities/menu'
import { cn } from '@/shared/lib'
import { DynamicIcon, type IconName } from '@/shared/ui'
import {
  kpiState,
  type DomainAlertSeverity,
  type DomainStatus,
  type KpiState,
} from '../model/domainStatus'

/** Alerts listed before the rest are summarised as "+N more". */
const MAX_ALERTS = 2

/** Pages listed for a domain with no status, before the rest are summarised. */
const MAX_PAGES = 6

/** Each panel row slides in a little after the one above it. */
const ROW_DELAY_MS = 40

const STATE_LABEL: Record<KpiState, string> = {
  good: 'Good',
  watch: 'Watch',
  poor: 'Poor',
  critical: 'Critical',
}

/** Worst first - a domain is as bad as its worst KPI. */
const STATE_ORDER: readonly KpiState[] = ['critical', 'poor', 'watch', 'good']

const STATE_COLOR: Record<KpiState, string> = {
  good: 'var(--domain-picker-good)',
  watch: 'var(--domain-picker-watch)',
  poor: 'var(--domain-picker-poor)',
  critical: 'var(--domain-picker-critical)',
}

const SEVERITY: Record<DomainAlertSeverity, { icon: LucideIcon; color: string }> = {
  critical: { icon: OctagonAlert, color: 'var(--domain-picker-critical)' },
  warning: { icon: TriangleAlert, color: 'var(--domain-picker-watch)' },
  info: { icon: Info, color: 'var(--domain-picker-info)' },
}

/** A row's slide-in, `index` rows after the panel's first. */
function rowIn(index: number): CSSProperties {
  return {
    animation: `domain-panel-in 320ms cubic-bezier(0.16, 1, 0.3, 1) ${index * ROW_DELAY_MS}ms both`,
  }
}

const DIVIDED_ROW = 'border-b border-[var(--domain-picker-node-border)]'

/** The domain's status: its worst state, how many KPIs are healthy, each KPI, the latest alerts. */
function StatusDetails({ status }: Readonly<{ status: DomainStatus }>) {
  const { t, i18n } = useTranslation()
  const percent = new Intl.NumberFormat(i18n.language, { style: 'percent' })
  const states = status.kpis.map((kpi) => kpiState(kpi.value))
  const worst = STATE_ORDER.find((state) => states.includes(state)) ?? 'good'
  const healthy = states.filter((state) => state === 'good').length
  const shown = status.alerts.slice(0, MAX_ALERTS)
  const more = status.openAlerts - shown.length
  const stateName = (state: KpiState) => t(`domainPicker.states.${state}`, STATE_LABEL[state])
  const ago = (minutes: number) =>
    minutes < 60
      ? t('domainPicker.minutesAgo', '{{minutes}}m ago', { minutes })
      : t('domainPicker.hoursAgo', '{{hours}}h ago', { hours: Math.round(minutes / 60) })

  return (
    <>
      <div className="mt-5 flex flex-wrap items-center gap-3" style={rowIn(1)}>
        <span
          className="inline-flex items-center gap-1.5 border px-2 py-0.5 text-sm font-semibold"
          style={{ color: STATE_COLOR[worst], borderColor: STATE_COLOR[worst] }}
        >
          <span aria-hidden="true" className="size-2 bg-current" />
          {stateName(worst)}
        </span>
        <span className="text-sm text-[var(--domain-picker-fg)]">
          {t('domainPicker.healthy', '{{healthy}} of {{total}} KPIs healthy', {
            healthy,
            total: status.kpis.length,
          })}
          {' · '}
          {t('domainPicker.openAlerts', '{{alerts}} open alerts', { alerts: status.openAlerts })}
        </span>
      </div>
      <ul
        aria-label={t('domainPicker.kpis', 'KPIs')}
        className="mt-4 flex flex-col border-t border-[var(--domain-picker-node-border)]"
      >
        {status.kpis.map((kpi, index) => {
          const state = states[index] ?? 'good'
          return (
            <li
              key={kpi.labelKey}
              className={cn('flex items-center gap-3 py-2.5', DIVIDED_ROW)}
              style={rowIn(index + 2)}
            >
              <span
                aria-hidden="true"
                className="size-2.5 shrink-0"
                style={{ backgroundColor: STATE_COLOR[state] }}
              />
              <span className="min-w-0 flex-1 truncate text-base text-[var(--domain-picker-fg)]">
                {t(kpi.labelKey, kpi.label)}
              </span>
              <span className="text-base font-semibold text-[var(--domain-picker-fg)]">
                {percent.format(kpi.value / 100)}
              </span>
              <span className="w-16 text-sm font-semibold text-[var(--domain-picker-fg)]">
                {stateName(state)}
              </span>
            </li>
          )
        })}
      </ul>
      {shown.length > 0 && (
        <section className="mt-5" style={rowIn(status.kpis.length + 2)}>
          <h3 className="flex items-center justify-between text-sm font-semibold uppercase tracking-widest text-[var(--domain-picker-fg-dim)]">
            {t('domainPicker.topAlerts', 'Top alerts')}
            {more > 0 && (
              <span className="normal-case tracking-normal">
                {t('domainPicker.moreAlerts', '+{{more}} more', { more })}
              </span>
            )}
          </h3>
          <ul className="mt-1 flex flex-col">
            {shown.map((alert) => {
              const { icon: Icon, color } = SEVERITY[alert.severity]
              return (
                <li key={alert.id} className={cn('flex items-center gap-3 py-2.5', DIVIDED_ROW)}>
                  <Icon aria-hidden="true" className="size-5 shrink-0" style={{ color }} />
                  <span className="min-w-0 flex-1 text-base text-[var(--domain-picker-fg)]">
                    {t(alert.textKey, alert.text)}
                  </span>
                  <span className="whitespace-nowrap text-sm text-[var(--domain-picker-fg-dim)]">
                    {ago(alert.minutesAgo)}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </>
  )
}

/** A domain with no status: its pages, the rest summarised. */
function PageList({ domain }: Readonly<{ domain: MenuNode }>) {
  const { t } = useTranslation()
  const pages = domain.children ?? []
  const shown = pages.slice(0, MAX_PAGES)
  const hidden = pages.length - shown.length
  if (shown.length === 0) return null
  return (
    <ul
      className="mt-5 flex flex-col gap-2 border-t border-[var(--domain-picker-node-border)] pt-4"
      style={rowIn(1)}
    >
      {shown.map((page) => (
        <li
          key={page.id}
          className="flex items-center gap-2 text-base text-[var(--domain-picker-fg)]"
        >
          <span aria-hidden="true" className="size-1.5 shrink-0 bg-[var(--domain-picker-accent)]" />
          {t(page.labelKey)}
        </li>
      ))}
      {hidden > 0 && (
        <li className="ps-3.5 text-sm text-[var(--domain-picker-fg-dim)]">
          {t('domainPicker.morePages', '+{{count}} more', { count: hidden })}
        </li>
      )}
    </ul>
  )
}

/**
 * The domain beside the picker's ring (the "Navigation 6c" design): its icon, name and
 * description, then its status when the application supplies one - the worst KPI state, how many
 * KPIs are healthy, each KPI's score and state, and the two latest alerts - or else its pages. A
 * locked domain only says the caller has no access. Each row slides in after the one above it.
 */
export function DomainStatusPanel({
  id,
  domain,
  status,
}: Readonly<{ id: string; domain: MenuNode; status: DomainStatus | undefined }>) {
  const { t } = useTranslation()
  return (
    <output id={id} className="block text-start">
      <div className="flex items-center gap-5" style={rowIn(0)}>
        <span
          data-icon-active
          className="shrink-0 text-[var(--domain-picker-accent)] drop-shadow-[0_0_14px_var(--domain-picker-glow)]"
        >
          {domain.icon ? (
            <DynamicIcon name={domain.icon as IconName} className="size-24" strokeWidth={1.25} />
          ) : (
            <LayoutGrid className="size-24" strokeWidth={1.25} />
          )}
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-3xl font-bold text-[var(--domain-picker-accent)]">
            {t(domain.labelKey)}
          </h2>
          {domain.descriptionKey && (
            <p className="text-base text-[var(--domain-picker-fg)]">{t(domain.descriptionKey)}</p>
          )}
        </div>
      </div>
      {domain.locked && (
        <p
          className="mt-5 flex items-center gap-2 border-t border-[var(--domain-picker-node-border)] pt-4 text-base text-[var(--domain-picker-fg-dim)]"
          style={rowIn(1)}
        >
          <Lock aria-hidden="true" className="size-4 shrink-0" />
          {t('domainPicker.locked', 'You do not have access to this domain')}
        </p>
      )}
      {!domain.locked && status && <StatusDetails status={status} />}
      {!domain.locked && !status && <PageList domain={domain} />}
    </output>
  )
}
