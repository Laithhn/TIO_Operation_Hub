/**
 * Formats a `Date` as `yyyy-MM-dd` using its local calendar fields, for APIs whose field is a
 * `DateOnly` rather than a timestamp. Deliberately not `date.toISOString()`, which is UTC and can
 * roll the date across a timezone boundary (e.g. 11pm local on the 5th becomes the 6th in UTC).
 */
export function toDateOnly(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}
