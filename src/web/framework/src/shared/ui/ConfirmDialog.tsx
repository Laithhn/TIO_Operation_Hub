import { useTranslation } from 'react-i18next'
import { Button } from './Button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from './Dialog'
import { Typography } from './Typography'

export interface ConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  message: string
  onConfirm: () => void | Promise<void>
  /** Overrides the default "Delete" confirm-button label (e.g. "Remove", "Deactivate"). */
  confirmLabel?: string
  /** Styles the confirm button as a destructive action - the common case (delete/remove). */
  destructive?: boolean
  isConfirming: boolean
  hasError: boolean
  errorMessage: string
  /** Second line below errorMessage - typically a more specific server-provided reason, so it
   * sits under the dialog's own curated context instead of replacing it. */
  errorDetail?: string
}

/** Generic "are you sure?" dialog - title, message, an error banner, and Cancel/Confirm buttons,
 * the confirm button showing a loading label while the action is in flight. For a single-click
 * confirmation action (delete, deactivate) outside a `<form>`, as opposed to `DialogSubmitFooter`
 * (a form's own submit footer). Compose call sites from this rather than re-copying the same
 * Dialog/DialogHeader/DialogTitle/DialogFooter markup per page. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  message,
  onConfirm,
  confirmLabel,
  destructive = true,
  isConfirming,
  hasError,
  errorMessage,
  errorDetail,
}: Readonly<ConfirmDialogProps>) {
  const { t } = useTranslation()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Typography variant="body">{message}</Typography>
        {hasError && (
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
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel', 'Cancel')}
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'primary'}
            disabled={isConfirming}
            onClick={() => void onConfirm()}
          >
            {isConfirming
              ? t('common.saving', 'Saving…')
              : (confirmLabel ?? t('common.delete', 'Delete'))}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
