import { afterEach, describe, expect, it, vi } from 'vitest'

const STORAGE_KEY = 'vitip-nav-domain'

async function importNavDomainSlice() {
  vi.resetModules()
  return import('./navDomainSlice')
}

afterEach(() => {
  window.localStorage.clear()
})

describe('navDomainSlice', () => {
  it('starts with no picked domain', async () => {
    const { navDomainReducer } = await importNavDomainSlice()
    expect(navDomainReducer(undefined, { type: '@@INIT' }).selectedDomainId).toBeNull()
  })

  it('records the picked domain', async () => {
    const { navDomainReducer, setSelectedDomain } = await importNavDomainSlice()
    expect(navDomainReducer(undefined, setSelectedDomain('monitoring')).selectedDomainId).toBe(
      'monitoring',
    )
  })

  it('restores a persisted pick', async () => {
    window.localStorage.setItem(STORAGE_KEY, 'enforcement')
    const { navDomainReducer } = await importNavDomainSlice()
    expect(navDomainReducer(undefined, { type: '@@INIT' }).selectedDomainId).toBe('enforcement')
  })
})
