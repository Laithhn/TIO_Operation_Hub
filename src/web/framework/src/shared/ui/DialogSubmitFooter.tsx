import { useTranslation } from 'react-i18next'
import { Button } from './Button'
import { DialogFooter } from './Dialog'
import { Typography } from './Typography'

export interface DialogSubmitFooterProps {
  submitError: boolean
  errorMessage: string
  /** Second line below errorMessage - typically a more specific server-provided reason, so it
   * sits under the dialog's own curated context instead of replacing it. */
  errorDetail?: string
  isSaving: boolean
  submitLabel: string
  onCancel: () => void
}

/** Inline error message + Cancel/Submit-with-loading footer, shared by any dialog form so it
 * doesn't need re-copying per dialog. Lives in shared/ui rather than a widget since sibling
 * widgets can't import each other under FSD's layer-direction rule. */
export function DialogSubmitFooter({
  submitError,
  errorMessage,
  errorDetail,
  isSaving,
  submitLabel,
  onCancel,
}: Readonly<DialogSubmitFooterProps>) {
  const { t } = useTranslation()
  return (
    <>
      {submitError && (
        <Typography variant="hint" className="text-destructive">
          {errorMessage}
          {errorDetail && (
            <>
              <br />
              {errorDetail}
            </>
          )}
        </Typography>
      )}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t('common.cancel', 'Cancel')}
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? t('common.saving', 'Saving…') : submitLabel}
        </Button>
      </DialogFooter>
    </>
  )
}
