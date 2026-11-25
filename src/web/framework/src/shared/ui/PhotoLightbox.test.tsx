import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PhotoLightbox, PhotoLightboxDialog } from './PhotoLightbox'

const IMAGES = [
  { id: '1', src: 'photo-1.jpg', alt: 'Installed sign' },
  { id: '2', src: 'photo-2.jpg', alt: 'Site overview', caption: 'Taken on-site' },
]

describe('PhotoLightbox', () => {
  it('renders one thumbnail button per image', () => {
    render(<PhotoLightbox images={IMAGES} />)
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })

  it('opens the enlarged view with a counter title and the caption, for a multi-image list', async () => {
    const user = userEvent.setup()
    render(<PhotoLightbox images={IMAGES} />)

    await user.click(screen.getAllByRole('button')[1])

    expect(await screen.findByRole('dialog', { name: 'Photo (2 / 2)' })).toBeInTheDocument()
    expect(screen.getByText('Taken on-site')).toBeInTheDocument()
  })

  it('titles the dialog with the image alt text when there is only one image', async () => {
    const user = userEvent.setup()
    render(<PhotoLightbox images={[IMAGES[0]]} />)

    await user.click(screen.getByRole('button'))

    expect(await screen.findByRole('dialog', { name: 'Installed sign' })).toBeInTheDocument()
  })

  it('closes when the dialog is dismissed', async () => {
    const user = userEvent.setup()
    render(<PhotoLightbox images={IMAGES} />)

    await user.click(screen.getAllByRole('button')[0])
    expect(await screen.findByRole('dialog')).toBeInTheDocument()

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('navigates to the next/previous image via the chevron buttons, wrapping around', async () => {
    const user = userEvent.setup()
    render(<PhotoLightbox images={IMAGES} />)

    await user.click(screen.getAllByRole('button')[0])
    expect(await screen.findByRole('dialog', { name: 'Photo (1 / 2)' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Next photo' }))
    expect(await screen.findByRole('dialog', { name: 'Photo (2 / 2)' })).toBeInTheDocument()

    // Wraps from the last image back to the first.
    await user.click(screen.getByRole('button', { name: 'Next photo' }))
    expect(await screen.findByRole('dialog', { name: 'Photo (1 / 2)' })).toBeInTheDocument()

    // Wraps backward from the first image to the last.
    await user.click(screen.getByRole('button', { name: 'Previous photo' }))
    expect(await screen.findByRole('dialog', { name: 'Photo (2 / 2)' })).toBeInTheDocument()
  })

  it('navigates via the arrow keys', async () => {
    const user = userEvent.setup()
    render(<PhotoLightbox images={IMAGES} />)

    await user.click(screen.getAllByRole('button')[0])
    expect(await screen.findByRole('dialog', { name: 'Photo (1 / 2)' })).toBeInTheDocument()

    await user.keyboard('{ArrowRight}')
    expect(await screen.findByRole('dialog', { name: 'Photo (2 / 2)' })).toBeInTheDocument()

    await user.keyboard('{ArrowLeft}')
    expect(await screen.findByRole('dialog', { name: 'Photo (1 / 2)' })).toBeInTheDocument()
  })

  it('renders no chevron navigation for a single-image list', async () => {
    const user = userEvent.setup()
    render(<PhotoLightbox images={[IMAGES[0]]} />)

    await user.click(screen.getByRole('button'))

    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Next photo' })).not.toBeInTheDocument()
  })

  it('renders a caller-supplied thumbnail overlay and footer as siblings of the thumbnail button', () => {
    render(
      <PhotoLightbox
        images={IMAGES}
        renderThumbnailOverlay={(image) => <span data-testid={`overlay-${image.id}`} />}
        renderThumbnailFooter={(image) => <span data-testid={`footer-${image.id}`} />}
      />,
    )

    expect(screen.getByTestId('overlay-1')).toBeInTheDocument()
    expect(screen.getByTestId('footer-1')).toBeInTheDocument()
  })
})

describe('PhotoLightboxDialog', () => {
  it('renders closed when activeIndex is null, and open with the image at the given index', () => {
    const { rerender } = render(
      <PhotoLightboxDialog
        images={IMAGES}
        activeIndex={null}
        onOpenChange={() => {}}
        onNavigate={() => {}}
      />,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()

    rerender(
      <PhotoLightboxDialog
        images={IMAGES}
        activeIndex={1}
        onOpenChange={() => {}}
        onNavigate={() => {}}
      />,
    )
    expect(screen.getByRole('dialog', { name: 'Photo (2 / 2)' })).toBeInTheDocument()
  })

  it('reports the navigated-to index via onNavigate rather than owning state itself', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(
      <PhotoLightboxDialog
        images={IMAGES}
        activeIndex={0}
        onOpenChange={() => {}}
        onNavigate={onNavigate}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Next photo' }))

    expect(onNavigate).toHaveBeenCalledWith(1)
  })
})
