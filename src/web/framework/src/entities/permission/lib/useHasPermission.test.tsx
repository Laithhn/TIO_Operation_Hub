import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { setPermissions } from '@/entities/permission'
import { useHasAnyPermission, useHasPermission, usePermissions } from './useHasPermission'

function Probe({ single, any: anyKeys }: { single?: string; any?: string[] }) {
  const has = useHasPermission(single)
  const hasAny = useHasAnyPermission(anyKeys ?? [])
  const all = usePermissions()
  return (
    <>
      <span data-testid="has">{String(has)}</span>
      <span data-testid="hasAny">{String(hasAny)}</span>
      <span data-testid="all">{all.join(',')}</span>
    </>
  )
}

function renderProbe(granted: string[], props: { single?: string; any?: string[] }) {
  const store = createTestStore()
  store.dispatch(setPermissions(granted))
  return renderWithProviders(<Probe {...props} />, { store })
}

describe('permission hooks', () => {
  it('grants access when the key is present and denies when missing', () => {
    renderProbe(['a.view'], { single: 'a.view', any: ['b.view'] })
    expect(screen.getByTestId('has')).toHaveTextContent('true')
    expect(screen.getByTestId('hasAny')).toHaveTextContent('false')
  })

  it('treats an undefined required permission as always visible', () => {
    renderProbe([], { single: undefined })
    expect(screen.getByTestId('has')).toHaveTextContent('true')
  })

  it('matches any of several keys and exposes the raw list', () => {
    renderProbe(['b.view', 'c.view'], { single: 'a.view', any: ['a.view', 'c.view'] })
    expect(screen.getByTestId('has')).toHaveTextContent('false')
    expect(screen.getByTestId('hasAny')).toHaveTextContent('true')
    expect(screen.getByTestId('all')).toHaveTextContent('b.view,c.view')
  })
})
