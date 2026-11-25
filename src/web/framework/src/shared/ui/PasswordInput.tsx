import * as React from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, EyeOff } from 'lucide-react'
import { cn } from '@/shared/lib'
import { IconButton } from './IconButton'
import { Input, type InputProps } from './Input'

export interface PasswordInputProps extends Omit<InputProps, 'type'> {
  /** Rendered inside the field on the start side, e.g. a lock glyph. */
  leadingIcon?: React.ReactNode
  /** Sizing for the positioning wrapper. A width belongs here, not on `className` - the toggle
   * button anchors to this element, so a width applied to the input alone leaves the button
   * floating at the end of a wider container. */
  containerClassName?: string
}

/**
 * A password field with a show/hide toggle - the one reusable password input, so it's ready to
 * be shared by every future credential form instead of getting hand-rolled per page.
 *
 * The toggle is not cosmetic: typing a password blind into a masked box with nothing to compare
 * against means a typo or a pasted trailing space only surfaces later as "this account can't log
 * in". Every consumer still has to pass its own `autoComplete` - `'current-password'` when
 * signing in, but `'new-password'` on any admin-facing form, or the browser's password manager
 * will autofill the wrong credentials over the field.
 */
export const PasswordInput = React.forwardRef<HTMLInputElement, PasswordInputProps>(
  ({ className, containerClassName, leadingIcon, ...props }, ref) => {
    const { t } = useTranslation()
    const [visible, setVisible] = React.useState(false)

    return (
      <div className={cn('relative', containerClassName)}>
        {leadingIcon}
        <Input
          ref={ref}
          type={visible ? 'text' : 'password'}
          className={cn(leadingIcon ? 'ps-9 pe-9' : 'pe-9', className)}
          {...props}
        />
        <IconButton
          type="button"
          size="sm"
          aria-label={
            visible
              ? t('common.passwordInput.hide', 'Hide password')
              : t('common.passwordInput.show', 'Show password')
          }
          onClick={() => setVisible((prev) => !prev)}
          className="absolute inset-y-0 end-1 my-auto text-muted-foreground"
        >
          {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </IconButton>
      </div>
    )
  },
)
PasswordInput.displayName = 'PasswordInput'
