import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import '@/shared/i18n'
import { useComboboxLabels } from './useComboboxLabels'

describe('useComboboxLabels', () => {
  it('resolves every Combobox label to its translated default', () => {
    const { result } = renderHook(() => useComboboxLabels())

    expect(result.current.placeholder).toBe('Select an option...')
    expect(result.current.searchPlaceholder).toBe('Search...')
    expect(result.current.noResults).toBe('No results.')
    expect(result.current.clear).toBe('Clear selection')
  })
})
