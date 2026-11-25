import * as React from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import L from 'leaflet'
import { LeafletMap } from './Map'
import { MAP_DARK_OVERLAY_CLASS_NAME, MAP_DARK_TILE_LAYER_CLASS_NAME } from './mapStyles'

// Leaflet needs a real browser layout/canvas to instantiate a map - stub react-leaflet's
// components (the e2e suite exercises the real map) and keep this test on Map.tsx's own logic:
// icon-URL fixing, dark-mode classes, and child composition.
vi.mock('react-leaflet', () => ({
  MapContainer: ({
    children,
    className,
    zoomControl,
  }: {
    children?: React.ReactNode
    className?: string
    zoomControl?: boolean
  }) => (
    <div data-testid="map-container" className={className} data-zoom-control={String(zoomControl)}>
      {children}
    </div>
  ),
  // Like Leaflet's own layer, the stub's container takes `className` once, on creation; the ref
  // hands Map.tsx the layer, whose getContainer() is that element.
  TileLayer: React.forwardRef(function TileLayer(
    { url, className }: { url: string; className?: string },
    ref: React.ForwardedRef<{ getContainer: () => HTMLElement | null }>,
  ) {
    const element = React.useRef<HTMLDivElement>(null)
    const [initialClassName] = React.useState(className ?? '')
    React.useImperativeHandle(ref, () => ({ getContainer: () => element.current }))
    return (
      <div
        ref={element}
        data-testid="tile-layer"
        data-url={url}
        data-classname={className ?? ''}
        className={initialClassName}
      />
    )
  }),
}))

const baseProps = {
  center: { lat: 25.2, lng: 55.3 },
  zoom: 13,
  tileUrl: 'https://tiles.example.test/{z}/{x}/{y}.png',
  attribution: 'Test attribution',
}

describe('LeafletMap', () => {
  it('renders a tile layer with the configured URL and composes children', () => {
    render(
      <LeafletMap {...baseProps}>
        <div data-testid="marker-child" />
      </LeafletMap>,
    )

    expect(screen.getByTestId('tile-layer')).toHaveAttribute('data-url', baseProps.tileUrl)
    expect(screen.getByTestId('marker-child')).toBeInTheDocument()
  })

  it('re-points Leaflet default marker icons at bundler-resolved URLs', () => {
    render(<LeafletMap {...baseProps} />)

    const options = (
      L.Icon.Default.prototype as unknown as { options: { iconUrl: string; shadowUrl: string } }
    ).options
    expect(options.iconUrl).toContain('marker-icon')
    expect(options.shadowUrl).toContain('marker-shadow')
  })

  it('stays light by default - no dark filter class or overlay', () => {
    const { container } = render(<LeafletMap {...baseProps} />)

    expect(screen.getByTestId('tile-layer')).toHaveAttribute('data-classname', '')
    expect(container.querySelector(`.${MAP_DARK_OVERLAY_CLASS_NAME}`)).not.toBeInTheDocument()
  })

  it('applies the dark tile filter class and overlay when dark', () => {
    const { container } = render(<LeafletMap {...baseProps} dark />)

    expect(screen.getByTestId('tile-layer')).toHaveAttribute(
      'data-classname',
      MAP_DARK_TILE_LAYER_CLASS_NAME,
    )
    expect(container.querySelector(`.${MAP_DARK_OVERLAY_CLASS_NAME}`)).toBeInTheDocument()
  })

  it('follows a theme switch on the live tile layer, without a reload', () => {
    const { rerender } = render(<LeafletMap {...baseProps} />)
    const tiles = screen.getByTestId('tile-layer')
    expect(tiles).not.toHaveClass(MAP_DARK_TILE_LAYER_CLASS_NAME)

    rerender(<LeafletMap {...baseProps} dark />)
    expect(tiles).toHaveClass(MAP_DARK_TILE_LAYER_CLASS_NAME)

    rerender(<LeafletMap {...baseProps} />)
    expect(tiles).not.toHaveClass(MAP_DARK_TILE_LAYER_CLASS_NAME)
  })

  it("shows Leaflet's zoom buttons unless told not to", () => {
    const { rerender } = render(<LeafletMap {...baseProps} />)
    expect(screen.getByTestId('map-container')).toHaveAttribute('data-zoom-control', 'true')

    rerender(<LeafletMap {...baseProps} zoomControl={false} />)
    expect(screen.getByTestId('map-container')).toHaveAttribute('data-zoom-control', 'false')
  })
})
