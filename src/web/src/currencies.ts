import type { Option } from './shared/ui/fields';

// The fixed currency list of contracts, payments and inventory (A140). It is not configurable: common currencies first
// (the region), then others; the server accepts any three-letter ISO code (Common/CurrencyCode.cs).
const CURRENCIES = ['AED', 'SAR', 'OMR', 'QAR', 'KWD', 'BHD', 'USD', 'EUR', 'GBP', 'CHF', 'EGP', 'JOD', 'IQD', 'MAD', 'DZD', 'TND', 'LBP', 'TRY', 'INR', 'PKR', 'CNY', 'JPY', 'RWF', 'BIF', 'KES', 'NGN', 'ZAR'];
const currencyName = (c: string) => { try { return new Intl.DisplayNames(['en'], { type: 'currency' }).of(c) ?? c; } catch { return c; } };

/** The dropdown options; a recorded code outside the list stays selectable on its own record. */
export const currencyOptions = (current?: string | null): Option[] =>
  [...CURRENCIES, ...(current && !CURRENCIES.includes(current) ? [current] : [])].map(c => ({ value: c, label: currencyName(c) === c ? c : `${c} · ${currencyName(c)}` }));
