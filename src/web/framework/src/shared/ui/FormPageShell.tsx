import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { Button } from './Button'
import { Card, CardContent } from './Card'
import { Typography } from './Typography'

export interface FormPageShellProps {
  title: string
  backTo: string
  onSubmit: (event: React.SyntheticEvent<HTMLFormElement>) => void | Promise<void>
  submitError: boolean
  isSubmitting: boolean
  children: React.ReactNode
  /** Overrides the default "Create" submit-button label (e.g. "New Role", "Submit for Review"). */
  submitLabel?: string
  /** Overrides the default "Saving…" submit-button label shown while isSubmitting. */
  submittingLabel?: string
  /** Overrides the default "Something went wrong." submit-error banner text. */
  errorMessage?: string
  /** Second banner line, below errorMessage/the default headline - typically a more specific
   * server-provided reason, so it sits under the page's own curated context instead of replacing
   * it. */
  errorDetail?: string
  /** Sets an ARIA role (e.g. "alert") on the submit-error banner. Omitted by default. */
  errorRole?: string
  /** Disables the submit button for a reason beyond isSubmitting (e.g. a required query hasn't resolved yet). */
  isSubmitDisabled?: boolean
}

/** Shared header/Card/form/submit-row scaffold for every "create"/"edit" page - back
 * button, headline, form wrapper, submit-error banner, and Cancel/Create buttons. Compose
 * future create/edit pages from this instead of re-copying the markup per page. */
export function FormPageShell({
  title,
  backTo,
  onSubmit,
  submitError,
  isSubmitting,
  children,
  submitLabel,
  submittingLabel,
  errorMessage,
  errorDetail,
  errorRole,
  isSubmitDisabled,
}: Readonly<FormPageShellProps>) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            void navigate(backTo)
          }}
        >
          <ArrowLeft className="size-4" />
          {t('common.back', 'Back')}
        </Button>
        <Typography variant="headline">{title}</Typography>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              void onSubmit(event)
            }}
            noValidate
          >
            {children}

            {submitError && (
              <Typography role={errorRole} variant="hint" className="text-destructive">
                {errorMessage ?? t('common.somethingWentWrong', 'Something went wrong.')}
                {errorDetail && (
                  <>
                    <br />
                    {errorDetail}
                  </>
                )}
              </Typography>
            )}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void navigate(backTo)
                }}
              >
                {t('common.cancel', 'Cancel')}
              </Button>
              <Button type="submit" disabled={isSubmitting || isSubmitDisabled}>
                {isSubmitting
                  ? (submittingLabel ?? t('common.saving', 'Saving…'))
                  : (submitLabel ?? t('common.create', 'Create'))}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
