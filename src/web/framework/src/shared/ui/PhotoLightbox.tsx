import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/shared/lib'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './Dialog'
import { Typography } from './Typography'

export interface PhotoLightboxImage {
  id: string
  src: string
  alt: string
  caption?: string
}

export interface PhotoLightboxDialogProps {
  images: PhotoLightboxImage[]
  /** The open image's index into `images`, or `null` when closed. Controlled - the caller owns
   * this state, so it can drive the dialog from its own thumbnail markup instead of the default
   * chip row `PhotoLightbox` renders. */
  activeIndex: number | null
  onOpenChange: (open: boolean) => void
  onNavigate: (index: number) => void
  /** Forwarded to every `<img>` - pass `'use-credentials'` for cookie-authenticated image
   * endpoints, omit for public URLs. */
  crossOrigin?: 'anonymous' | 'use-credentials'
}

/**
 * The popup half of `PhotoLightbox` - a dialog showing one image at a time with Previous/Next
 * navigation (chevrons and arrow keys) and a "N / total" counter title - split out as its own
 * controlled component so a page with its own thumbnail markup (e.g. one that needs per-photo
 * action buttons alongside the image, not just a bare chip) can reuse the popup without also
 * taking `PhotoLightbox`'s default thumbnail row. `PhotoLightbox` itself is a thin uncontrolled
 * wrapper around this for the common case.
 */
export function PhotoLightboxDialog({
  images,
  activeIndex,
  onOpenChange,
  onNavigate,
  crossOrigin,
}: Readonly<PhotoLightboxDialogProps>) {
  const { t } = useTranslation()
  const active = activeIndex === null ? null : images[activeIndex]
  // 1-based, for the "N / total" title below - computed alongside `active` (not inline in the
  // JSX that only renders once `active` is truthy) so both its branches are real, reachable
  // states rather than one of them being dead code guaranteed unreachable by `active`'s own
  // truthiness check.
  const activeNumber = activeIndex === null ? 0 : activeIndex + 1

  function goToOffset(offset: number) {
    if (activeIndex === null) return
    onNavigate((activeIndex + offset + images.length) % images.length)
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goToOffset(-1)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      goToOffset(1)
    }
  }

  return (
    <Dialog open={!!active} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl" onKeyDown={handleKeyDown}>
        {active && (
          <>
            <DialogHeader>
              <DialogTitle>
                {images.length > 1
                  ? t('common.photoLightbox.photoWithCount', 'Photo ({{current}} / {{total}})', {
                      current: activeNumber,
                      total: images.length,
                    })
                  : active.alt}
              </DialogTitle>
            </DialogHeader>
            <div className="relative">
              <img
                src={active.src}
                alt={active.alt}
                crossOrigin={crossOrigin}
                className="max-h-[70vh] w-full rounded-md object-contain"
              />
              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => goToOffset(-1)}
                    aria-label={t('common.photoLightbox.previousPhoto', 'Previous photo')}
                    className="absolute inset-y-0 start-1 my-auto flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                  >
                    <ChevronLeft className="size-5 rtl:rotate-180" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goToOffset(1)}
                    aria-label={t('common.photoLightbox.nextPhoto', 'Next photo')}
                    className="absolute inset-y-0 end-1 my-auto flex size-8 cursor-pointer items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70"
                  >
                    <ChevronRight className="size-5 rtl:rotate-180" />
                  </button>
                </>
              )}
            </div>
            {active.caption && (
              <Typography variant="hint" className="text-center">
                {active.caption}
              </Typography>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

export interface PhotoLightboxProps {
  images: PhotoLightboxImage[]
  /** Forwarded to every `<img>` - pass `'use-credentials'` for cookie-authenticated image
   * endpoints, omit for public URLs. */
  crossOrigin?: 'anonymous' | 'use-credentials'
  className?: string
  /** Overrides the default `size-14` thumbnail chip - e.g. `'aspect-square w-full'` for a grid
   * of tiles rather than a row of small chips. */
  thumbnailClassName?: string
  /** Rendered as a sibling of the thumbnail trigger button, inside the same `relative` wrapper -
   * never nested inside it, since a `<button>` inside a `<button>` is invalid HTML. Use for a
   * per-photo overlay action such as a delete button. */
  renderThumbnailOverlay?: (image: PhotoLightboxImage) => React.ReactNode
  /** Same sibling-not-nested rule as `renderThumbnailOverlay`, but rendered in normal flow *below*
   * the tile rather than floating over it - for a per-photo caption or small form that needs its
   * own space. */
  renderThumbnailFooter?: (image: PhotoLightboxImage) => React.ReactNode
}

/**
 * A row (or grid) of clickable photo thumbnails that open a larger view in a dialog on click,
 * with Previous/Next navigation through the full `images` list once open - generic over any
 * image list (no entity dependency, per FSD - shared/ui may not import from entities). Reach for
 * this anywhere a page shows a handful of reviewable photos instead of re-rolling
 * thumbnail-plus-click-to-enlarge markup per page. A thin uncontrolled wrapper around
 * `PhotoLightboxDialog` - use that directly instead when the caller already has its own
 * thumbnail markup (e.g. a reviewable photo card with its own action buttons).
 */
export function PhotoLightbox({
  images,
  crossOrigin,
  className,
  thumbnailClassName,
  renderThumbnailOverlay,
  renderThumbnailFooter,
}: Readonly<PhotoLightboxProps>) {
  const [openIndex, setOpenIndex] = React.useState<number | null>(null)

  return (
    <>
      <div className={cn('flex flex-wrap gap-1.5', className)}>
        {images.map((image, index) => (
          <div key={image.id} className="relative">
            <button
              type="button"
              onClick={() => setOpenIndex(index)}
              className={cn(
                'shrink-0 cursor-pointer overflow-hidden rounded-md border border-border bg-muted transition-opacity hover:opacity-80',
                // A default size-14 chip and a caller-supplied thumbnailClassName (e.g.
                // 'aspect-square w-full') both set width/height, and twMerge doesn't reliably
                // reconcile `size-*` against `w-*`/`aspect-*` - so only one is ever applied,
                // rather than merging them and risking a fixed 56px height surviving under a
                // stretched width (a real regression: tiles rendered squished, not square).
                thumbnailClassName ?? 'size-14',
              )}
            >
              <img
                src={image.src}
                alt={image.alt}
                crossOrigin={crossOrigin}
                className="size-full object-cover"
              />
            </button>
            {renderThumbnailOverlay?.(image)}
            {renderThumbnailFooter?.(image)}
          </div>
        ))}
      </div>
      <PhotoLightboxDialog
        images={images}
        activeIndex={openIndex}
        onOpenChange={(open) => !open && setOpenIndex(null)}
        onNavigate={setOpenIndex}
        crossOrigin={crossOrigin}
      />
    </>
  )
}
