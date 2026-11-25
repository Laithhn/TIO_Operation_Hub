import { describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import '@/shared/i18n'
import { useDataTableLabels } from './useDataTableLabels'

describe('useDataTableLabels', () => {
  it('resolves every DataTable label, including the two formatter functions', () => {
    const { result } = renderHook(() => useDataTableLabels())

    expect(result.current.rowsPerPage).toBe('Rows per page')
    expect(result.current.noResults).toBe('No results.')
    expect(result.current.pageInfo(2, 5)).toBe('Page 2 of 5')
    expect(result.current.showingInfo(1, 20, 137)).toBe('Showing 1-20 of 137')
  })
})
