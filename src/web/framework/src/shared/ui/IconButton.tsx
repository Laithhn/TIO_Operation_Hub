import * as React from 'react'
import { Button, type ButtonProps } from './Button'
import { cn } from '@/shared/lib'

export interface IconButtonProps extends Omit<ButtonProps, 'size'> {
  'aria-label': string
  size?: 'sm' | 'md' | 'lg'
}

const sizeClasses = {
  sm: 'size-8',
  md: 'size-10',
  lg: 'size-12',
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, variant = 'ghost', size = 'md', ...props }, ref) => (
    <Button
      ref={ref}
      variant={variant}
      className={cn(sizeClasses[size], 'p-0', className)}
      {...props}
    />
  ),
)
IconButton.displayName = 'IconButton'
