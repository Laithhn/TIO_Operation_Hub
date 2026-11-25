import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/shared/lib'

/**
 * The type roles of the design system. Applications pick a ROLE, never a size: the mapping
 * role -> size/weight lives here (and the sizes themselves in theme.css), so a redesign that
 * changes what "body" or "caption" means reaches every application without a code change -
 * see the application-style-discipline ESLint rule in eslint.config.js, which bans raw text-*
 * size utilities in application code.
 */
const typographyVariants = cva('', {
  variants: {
    variant: {
      headline: 'text-2xl font-bold',
      title: 'text-lg font-bold',
      label: 'text-sm font-semibold',
      body: 'text-base font-normal',
      /** Secondary copy in dense UI (panel rows, list items) - one step below body. */
      small: 'text-sm font-normal',
      hint: 'text-sm font-normal text-muted-foreground',
      /** The smallest role: timestamps, meta lines, counters. Color inherited, like `small`. */
      caption: 'text-xs font-normal',
    },
  },
  defaultVariants: { variant: 'body' },
})

type TypographyTag = 'h1' | 'h2' | 'h3' | 'h4' | 'p' | 'span' | 'div'

const defaultTagByVariant: Record<
  NonNullable<VariantProps<typeof typographyVariants>['variant']>,
  TypographyTag
> = {
  headline: 'h1',
  title: 'h2',
  label: 'p',
  body: 'p',
  small: 'p',
  hint: 'p',
  caption: 'span',
}

export interface TypographyProps
  extends React.HTMLAttributes<HTMLElement>, VariantProps<typeof typographyVariants> {
  as?: TypographyTag
}

export function Typography({
  className,
  variant = 'body',
  as,
  ...props
}: Readonly<TypographyProps>) {
  const Tag = as ?? defaultTagByVariant[variant ?? 'body']
  return React.createElement(Tag, {
    className: cn(typographyVariants({ variant }), className),
    ...props,
  })
}
