import { describe, expect, it } from 'vitest'
import type { MenuNode } from '@/entities/menu'
import { findFirstRoute, isDomainMenu, resolveSelectedDomain } from './domains'

const MONITORING: MenuNode = {
  id: 'monitoring',
  labelKey: 'nav.monitoring',
  children: [
    { id: 'm-home', labelKey: 'nav.dashboardHome', route: '/' },
    { id: 'm-health', labelKey: 'nav.monitoringDeviceHealth', route: '/monitoring/health' },
  ],
}
const ENFORCEMENT: MenuNode = {
  id: 'enforcement',
  labelKey: 'nav.enforcement',
  children: [
    {
      id: 'e-group',
      labelKey: 'nav.enforcementReports',
      children: [{ id: 'e-queue', labelKey: 'nav.enforcementViolationQueue', route: '/queue' }],
    },
  ],
}
const DOMAINS = [MONITORING, ENFORCEMENT]

describe('isDomainMenu', () => {
  it('is true when every depth-0 node is a route-less group with children', () => {
    expect(isDomainMenu(DOMAINS)).toBe(true)
  })

  it('is false for an empty menu, a depth-0 page, or an empty group', () => {
    expect(isDomainMenu([])).toBe(false)
    expect(isDomainMenu([MONITORING, { id: 'p', labelKey: 'nav.dashboard', route: '/p' }])).toBe(
      false,
    )
    expect(isDomainMenu([{ id: 'g', labelKey: 'nav.dashboard', children: [] }])).toBe(false)
  })

  it('accepts a locked domain without children, but not a menu of only locked domains', () => {
    const locked: MenuNode = { id: 'locked', labelKey: 'nav.dashboard', locked: true }
    expect(isDomainMenu([...DOMAINS, locked])).toBe(true)
    expect(isDomainMenu([locked])).toBe(false)
  })
})

describe('resolveSelectedDomain', () => {
  it('keeps the picked domain while it contains the current page', () => {
    expect(resolveSelectedDomain(DOMAINS, 'enforcement', '/queue')).toBe(ENFORCEMENT)
  })

  it('follows a deep link into another domain', () => {
    expect(resolveSelectedDomain(DOMAINS, 'enforcement', '/monitoring/health')).toBe(MONITORING)
  })

  it('follows a details page to the domain of its list', () => {
    expect(resolveSelectedDomain(DOMAINS, 'monitoring', '/queue/CAS-1')).toBe(ENFORCEMENT)
    expect(resolveSelectedDomain(DOMAINS, 'enforcement', '/monitoring/health/cam-4')).toBe(
      MONITORING,
    )
  })

  it("never takes the home route for a details page's parent", () => {
    expect(resolveSelectedDomain(DOMAINS, 'enforcement', '/other/page')).toBe(ENFORCEMENT)
  })

  it('keeps the pick when no domain contains the current page', () => {
    expect(resolveSelectedDomain(DOMAINS, 'enforcement', '/unknown')).toBe(ENFORCEMENT)
  })

  it('falls back to the first domain without a valid pick', () => {
    expect(resolveSelectedDomain(DOMAINS, 'gone', '/unknown')).toBe(MONITORING)
    expect(resolveSelectedDomain(DOMAINS, null, '/unknown')).toBe(MONITORING)
  })

  it('is null without domains', () => {
    expect(resolveSelectedDomain([], null, '/')).toBeNull()
  })
})

describe('findFirstRoute', () => {
  it('returns the first route in depth-first order', () => {
    expect(findFirstRoute(DOMAINS)).toBe('/')
    expect(findFirstRoute(ENFORCEMENT.children ?? [])).toBe('/queue')
  })

  it('is null when nothing has a route', () => {
    expect(findFirstRoute([{ id: 'x', labelKey: 'nav.dashboard', children: [] }])).toBeNull()
  })
})
