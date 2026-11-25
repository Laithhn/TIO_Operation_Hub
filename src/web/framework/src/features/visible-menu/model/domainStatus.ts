import { createContext, useContext } from 'react'

/** How a KPI is doing: from Good (80% and up) down to Critical (under 50%). */
export type KpiState = 'good' | 'watch' | 'poor' | 'critical'

/** One KPI of a domain, as a score out of 100. */
export interface DomainKpi {
  /** i18n key of the KPI's name - the application's own namespace. */
  readonly labelKey: string
  /** English default for `labelKey`. */
  readonly label: string
  /** 0-100 */
  readonly value: number
}

export type DomainAlertSeverity = 'critical' | 'warning' | 'info'

export interface DomainAlert {
  readonly id: string
  readonly severity: DomainAlertSeverity
  /** i18n key of the alert's text - the application's own namespace. */
  readonly textKey: string
  /** English default for `textKey`. */
  readonly text: string
  /** How long ago it was raised. */
  readonly minutesAgo: number
}

/** A domain's status, shown beside the domain picker's ring while the domain is hovered. */
export interface DomainStatus {
  readonly kpis: readonly DomainKpi[]
  /** The latest alerts, most recent or most severe first - the picker lists the first two. */
  readonly alerts: readonly DomainAlert[]
  /** Every open alert, also those not in `alerts`. */
  readonly openAlerts: number
}

/** A domain's status by its menu id - undefined for a domain with none. */
export type DomainStatusSource = (domainId: string) => DomainStatus | undefined

/** The application's status source (`createFrameworkRouter({ domainStatus })`), or null. */
export const DomainStatusContext = createContext<DomainStatusSource | null>(null)

export function useDomainStatus(): DomainStatusSource | null {
  return useContext(DomainStatusContext)
}

/** The lowest score of each state, best first. */
const KPI_THRESHOLDS: readonly (readonly [KpiState, number])[] = [
  ['good', 80],
  ['watch', 65],
  ['poor', 50],
  ['critical', 0],
]

/** The state of a KPI scoring `value` out of 100. */
export function kpiState(value: number): KpiState {
  return KPI_THRESHOLDS.find(([, min]) => value >= min)?.[0] ?? 'critical'
}
