import { afterEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ScrollStrip } from './ScrollStrip'

const renderPageLabel = (current: number, total: number) => `Page ${current} of ${total}`

function stubScrollMetrics(scrollWidth: number, clientWidth: number) {
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get: () => scrollWidth,
  })
  Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => clientWidth,
  })
}

describe('ScrollStrip', () => {
  afterEach(() => {
    Reflect.deleteProperty(HTMLElement.prototype, 'scrollWidth')
    Reflect.deleteProperty(HTMLElement.prototype, 'clientWidth')
  })

  it('renders no arrows or dots when everything fits on one page', () => {
    stubScrollMetrics(400, 400)
    render(
      <ScrollStrip previousLabel="Previous" nextLabel="Next" renderPageLabel={renderPageLabel}>
        <div>Card A</div>
      </ScrollStrip>,
    )

    expect(screen.queryByRole('button', { name: 'Previous' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  })

  it('renders prev/next arrows and page dots once content overflows, disabling at the boundaries', () => {
    stubScrollMetrics(1200, 400)
    render(
      <ScrollStrip previousLabel="Previous" nextLabel="Next" renderPageLabel={renderPageLabel}>
        <div>Card A</div>
        <div>Card B</div>
        <div>Card C</div>
      </ScrollStrip>,
    )

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Page 1 of 3' })).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(screen.getByRole('button', { name: 'Page 2 of 3' })).toHaveAttribute(
      'aria-current',
      'false',
    )
  })

  it('advances a page via the next arrow and reflects the new position after a scroll event', async () => {
    stubScrollMetrics(1200, 400)
    const scrollBySpy = vi.fn()
    Element.prototype.scrollBy = scrollBySpy
    const user = userEvent.setup()

    render(
      <ScrollStrip previousLabel="Previous" nextLabel="Next" renderPageLabel={renderPageLabel}>
        <div>Card A</div>
        <div>Card B</div>
        <div>Card C</div>
      </ScrollStrip>,
    )

    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(scrollBySpy).toHaveBeenCalledWith(
      expect.objectContaining({ left: 400, behavior: 'smooth' }),
    )

    // Simulate the track having actually scrolled one page, then let the component's own scroll
    // listener recompute the current page from it.
    const track = screen.getByRole('button', { name: 'Next' }).previousElementSibling as HTMLElement
    track.scrollLeft = 400
    fireEvent.scroll(track)

    expect(screen.getByRole('button', { name: 'Previous' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Page 2 of 3' })).toHaveAttribute(
      'aria-current',
      'true',
    )

    await user.click(screen.getByRole('button', { name: 'Previous' }))
    expect(scrollBySpy).toHaveBeenCalledWith(
      expect.objectContaining({ left: -400, behavior: 'smooth' }),
    )

    Reflect.deleteProperty(Element.prototype, 'scrollBy')
  })

  it('jumps to a page via its dot', async () => {
    stubScrollMetrics(1200, 400)
    const scrollToSpy = vi.fn()
    Element.prototype.scrollTo = scrollToSpy
    const user = userEvent.setup()

    render(
      <ScrollStrip previousLabel="Previous" nextLabel="Next" renderPageLabel={renderPageLabel}>
        <div>Card A</div>
        <div>Card B</div>
        <div>Card C</div>
      </ScrollStrip>,
    )

    await user.click(screen.getByRole('button', { name: 'Page 3 of 3' }))
    expect(scrollToSpy).toHaveBeenCalledWith(
      expect.objectContaining({ left: 800, behavior: 'smooth' }),
    )

    Reflect.deleteProperty(Element.prototype, 'scrollTo')
  })
})
