import { render, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Home } from 'lucide-react'
import { DynamicIcon } from './DynamicIcon'
import { clearIconRegistry, registerIcons } from './iconRegistry'

vi.mock('lucide-react/dynamic', () => ({
  dynamicIconImports: {
    house: () => Promise.resolve({ __iconNode: [] }),
    bell: () => Promise.reject(new Error('chunk load failed')),
  },
}))

afterEach(() => {
  vi.restoreAllMocks()
  clearIconRegistry()
})

describe('DynamicIcon', () => {
  it('reports through the shared error seam when the icon chunk fails to load', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const { container } = render(<DynamicIcon name="bell" />)

    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith('[reportError]', expect.any(Error), {
        component: 'DynamicIcon',
        iconName: 'bell',
      }),
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing on first mount, then the icon once the async import resolves', async () => {
    const { container } = render(<DynamicIcon name="house" data-testid="house-icon" />)

    expect(container).toBeEmptyDOMElement()

    await waitFor(() => expect(container.querySelector('svg')).not.toBeNull())
  })

  it('renders a registered icon synchronously, with no async round-trip', () => {
    registerIcons({ house: Home })

    const { container } = render(<DynamicIcon name="house" />)

    // No `await`/`waitFor` - a registered icon must already be in the DOM on first render.
    expect(container.querySelector('svg')).not.toBeNull()
  })

  it('falls back to the async path for a name that was never registered', async () => {
    registerIcons({ house: Home })
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const { container } = render(<DynamicIcon name="bell" />)
    expect(container).toBeEmptyDOMElement()

    await waitFor(() => expect(spy).toHaveBeenCalled())
  })
})
