import { expect, it } from 'vitest';
import { currencyOptions } from './currencies';

it('offers the fixed currencies with their names and keeps a recorded code outside the list', () => {
  const values = currencyOptions().map(o => o.value);
  expect(values.slice(0, 2)).toEqual(['AED', 'SAR']);
  expect(currencyOptions('AED')).toHaveLength(values.length);
  expect(currencyOptions('XTS').at(-1)!.value).toBe('XTS');
  expect(currencyOptions('Legacy1').at(-1)).toEqual({ value: 'Legacy1', label: 'Legacy1' });
  expect(currencyOptions().find(o => o.value === 'USD')!.label).toMatch(/^USD · /);
});
