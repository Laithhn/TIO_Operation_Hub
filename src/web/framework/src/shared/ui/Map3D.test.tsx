import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { Map3D } from './Map3D'

const { getWebglSupported } = vi.hoisted(() => ({ getWebglSupported: vi.fn(() => true) }))

vi.mock('@/shared/lib', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/shared/lib')>()),
  isWebglSupported: () => getWebglSupported(),
}))

// The real Map3DView needs WebGL/maplibre - substitute the lazy chunk itself.
vi.mock('./Map3DView', () => ({
  default: () => <div data-testid="map3d-view" />,
}))

describe('Map3D', () => {
  it('renders only the fallback when WebGL is unsupported', () => {
    getWebglSupported.mockReturnValue(false)
    render(
      <Map3D
        longitude={55.3}
        latitude={25.2}
        zoom={12}
        mapStyle="https://style.example.test/style.json"
        fallback={<div data-testid="fallback" />}
      />,
    )

    expect(screen.getByTestId('fallback')).toBeInTheDocument()
    expect(screen.queryByTestId('map3d-view')).not.toBeInTheDocument()
  })

  it('renders nothing when WebGL is unsupported and no fallback is given', () => {
    getWebglSupported.mockReturnValue(false)
    const { container } = render(
      <Map3D
        longitude={55.3}
        latitude={25.2}
        zoom={12}
        mapStyle="https://style.example.test/style.json"
      />,
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('lazy-loads the MapLibre view when WebGL is supported', async () => {
    getWebglSupported.mockReturnValue(true)
    render(
      <Map3D
        longitude={55.3}
        latitude={25.2}
        zoom={12}
        mapStyle="https://style.example.test/style.json"
      />,
    )

    expect(await screen.findByTestId('map3d-view')).toBeInTheDocument()
  })
})
