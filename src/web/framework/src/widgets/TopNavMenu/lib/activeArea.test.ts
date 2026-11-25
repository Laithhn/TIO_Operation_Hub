import { describe, expect, it } from 'vitest'
import type { MenuNode } from '@/entities/menu'
import { findActiveAreaId } from './activeArea'

const AREAS: MenuNode[] = [
  { id: 'home', labelKey: 'x', route: '/' },
  {
    id: 'command-center',
    labelKey: 'x',
    children: [
      { id: 'cc-heatmap', labelKey: 'x', route: '/command-center/heatmap' },
      {
        id: 'cc-alerts-group',
        labelKey: 'x',
        children: [{ id: 'cc-live-events', labelKey: 'x', route: '/command-center/live-events' }],
      },
    ],
  },
]

describe('findActiveAreaId', () => {
  it('matches a routed area exactly', () => {
    expect(findActiveAreaId(AREAS, '/')).toBe('home')
  })

  it('matches a depth-1 child by prefix through its parent area', () => {
    expect(findActiveAreaId(AREAS, '/command-center/heatmap')).toBe('command-center')
  })

  it('matches a route nested one level below a depth-1 leaf (prefix match)', () => {
    // a detail/edit route under a leaf, e.g. /command-center/heatmap/123 - containsRoute's
    // exact-match wouldn't catch this, which is exactly why this helper exists.
    expect(findActiveAreaId(AREAS, '/command-center/heatmap/123')).toBe('command-center')
  })

  it('matches a depth-2 grandchild route through its ancestor area', () => {
    expect(findActiveAreaId(AREAS, '/command-center/live-events')).toBe('command-center')
  })

  it('returns null for a route matching no area', () => {
    expect(findActiveAreaId(AREAS, '/unknown')).toBeNull()
  })
})
