import { describe, expect, it, vi } from 'vitest'
import { fromRing, toHex, toRing } from './drawing'

const corners = [
  { latitude: 1, longitude: 10 },
  { latitude: 2, longitude: 20 },
  { latitude: 3, longitude: 30 },
]

describe('drawing rings', () => {
  it('closes the corners into a GeoJSON ring of [longitude, latitude], and opens it again', () => {
    const ring = toRing(corners)
    expect(ring).toEqual([
      [10, 1],
      [20, 2],
      [30, 3],
      [10, 1],
    ])
    expect(fromRing(ring)).toEqual(corners)
  })

  it('leaves no corners as no ring', () => {
    expect(toRing([])).toEqual([])
    expect(fromRing([[5, 6]])).toEqual([{ latitude: 6, longitude: 5 }])
  })
})

describe('toHex', () => {
  it('keeps a hex colour, and falls back where the canvas reads nothing', () => {
    expect(toHex('#12ab34')).toBe('#12ab34')
    // jsdom has no canvas: anything but #rrggbb falls back
    expect(toHex('rgb(1, 2, 3)', '#000000')).toBe('#000000')
  })

  it("reads any other colour as the canvas's hex, and falls back on one it can't read", () => {
    // a canvas keeps the last colour it could read, as #rrggbb
    const known: Record<string, string> = { '#000000': '#000000', 'rgb(1, 2, 3)': '#010203' }
    let style = ''
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      get fillStyle() {
        return style
      },
      set fillStyle(value: string) {
        style = known[value] ?? style
      },
    } as unknown as CanvasRenderingContext2D)

    expect(toHex('rgb(1, 2, 3)', '#000000')).toBe('#010203')
    expect(toHex('not-a-colour', '#000000')).toBe('#000000')
    getContext.mockRestore()
  })
})
