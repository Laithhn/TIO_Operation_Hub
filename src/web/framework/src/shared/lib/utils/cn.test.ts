import { describe, expect, it } from 'vitest'
import { cn } from './cn'

describe('cn', () => {
  it('joins classes and drops falsy or disabled ones', () => {
    expect(cn('a', { b: false, c: true }, undefined, null)).toBe('a c')
  })

  it('resolves conflicting Tailwind utilities in favour of the later one', () => {
    expect(cn('p-2 text-sm', 'p-4')).toBe('text-sm p-4')
  })
})
