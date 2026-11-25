/**
 * How many of the docked nav's pages fit in the header, in menu order - the rest go into the
 * "More" menu. The pages split around the centre logo (the first half before it, the rest after
 * it, an odd one out after it), and the "More" button, when it shows, is the last entry after the
 * logo. Each side must fit in `sideWidth`, so the logo stays at the header's exact centre.
 *
 * @param widths each page's width, in menu order
 * @param moreWidth the "More" button's width
 * @param sideWidth the room on each side of the logo
 */
export function fitAreas(widths: readonly number[], moreWidth: number, sideWidth: number): number {
  const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0)
  for (let count = widths.length; count > 0; count--) {
    const entries = count < widths.length ? [...widths.slice(0, count), moreWidth] : widths
    const half = Math.floor(entries.length / 2)
    if (sum(entries.slice(0, half)) <= sideWidth && sum(entries.slice(half)) <= sideWidth) {
      return count
    }
  }
  return 0
}
