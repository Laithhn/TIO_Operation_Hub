import { describe, expect, it } from 'vitest'
import type { MenuNode } from '../model/types'
import { containsRoute, isRouteActive } from './menuTree'

const TREE: MenuNode[] = [
  {
    id: 'group',
    labelKey: 'nav.group',
    children: [
      { id: 'leaf', labelKey: 'nav.leaf', route: '/factories' },
      {
        id: 'nested-group',
        labelKey: 'nav.nestedGroup',
        children: [{ id: 'nested-leaf', labelKey: 'nav.nestedLeaf', route: '/factories/deep' }],
      },
    ],
  },
]

describe('containsRoute', () => {
  it('finds a route on a direct child', () => {
    expect(containsRoute(TREE, '/factories')).toBe(true)
  })

  it('finds a route nested more than one level deep', () => {
    expect(containsRoute(TREE, '/factories/deep')).toBe(true)
  })

  it('returns false when no node in the subtree matches', () => {
    expect(containsRoute(TREE, '/unrelated')).toBe(false)
  })
})

describe('isRouteActive', () => {
  it('matches an exact route', () => {
    expect(isRouteActive('/factories', '/factories')).toBe(true)
  })

  it('matches a child path under the route', () => {
    expect(isRouteActive('/factories', '/factories/new')).toBe(true)
  })

  it('does not match a sibling route with a shared prefix', () => {
    expect(isRouteActive('/factories', '/factories-archive')).toBe(false)
  })

  it('does not match an unrelated route', () => {
    expect(isRouteActive('/factories', '/permits')).toBe(false)
  })
})
