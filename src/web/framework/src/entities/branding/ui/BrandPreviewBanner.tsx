import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { Eye } from 'lucide-react'
import { Button } from '@/shared/ui'
import { useBrandPreview, usePublishedBranding } from '../lib/useBranding'
import { previewBranding } from '../model/brandingSlice'

/**
 * Across the very top of the app, above the header, while an admin previews a draft brand: says
 * only they see it (everyone else still sees the published version, or the product look), and
 * offers Exit preview. Renders nothing otherwise.
 */
export function BrandPreviewBanner() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const isPreviewing = useBrandPreview()
  const published = usePublishedBranding()
  if (!isPreviewing) return null

  return (
    <div
      role="status"
      className="flex min-h-9 shrink-0 flex-wrap items-center gap-2.5 border-b border-border bg-card px-3.5 py-1 text-sm text-card-foreground shadow-[inset_4px_0_0_var(--warning)]"
    >
      <Eye aria-hidden className="size-4 shrink-0" />
      <span className="font-bold">
        {t('branding.previewing', 'Previewing your draft on this page')}
      </span>
      <span className="text-muted-foreground">
        {published
          ? t(
              'branding.previewingHint',
              'Only you can see it. Everyone else still sees Version {{version}}.',
              { version: published.version },
            )
          : t(
              'branding.previewingProductHint',
              'Only you can see it. Everyone else still sees the product look.',
            )}
      </span>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="ms-auto"
        onClick={() => dispatch(previewBranding(null))}
      >
        {t('branding.exitPreview', 'Exit preview')}
      </Button>
    </div>
  )
}
