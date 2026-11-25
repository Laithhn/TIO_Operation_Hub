import { afterEach, describe, expect, it } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import i18n from './i18n'
import { useIsRtl } from './useIsRtl'

afterEach(async () => {
  await act(() => i18n.changeLanguage('en'))
})

describe('useIsRtl', () => {
  it('is false for English', () => {
    const { result } = renderHook(() => useIsRtl())
    expect(result.current).toBe(false)
  })

  it('is true for Arabic', async () => {
    await act(() => i18n.changeLanguage('ar'))
    const { result } = renderHook(() => useIsRtl())
    expect(result.current).toBe(true)
  })

  it('falls back to false for an unrecognized language code', async () => {
    await act(() => i18n.changeLanguage('zz'))
    const { result } = renderHook(() => useIsRtl())
    expect(result.current).toBe(false)
  })
})
