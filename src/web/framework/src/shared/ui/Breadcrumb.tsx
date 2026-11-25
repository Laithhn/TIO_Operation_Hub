import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/shared/lib'

export function Breadcrumb({ className, ...props }: React.ComponentProps<'nav'>) {
  return <nav aria-label="breadcrumb" className={className} {...props} />
}

export function BreadcrumbList({ className, ...props }: React.ComponentProps<'ol'>) {
  return (
    <ol
      className={cn('flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground', className)}
      {...props}
    />
  )
}

export function BreadcrumbItem({ className, ...props }: React.ComponentProps<'li'>) {
  return <li className={cn('inline-flex items-center gap-1.5', className)} {...props} />
}

export interface BreadcrumbLinkProps extends React.ComponentProps<'a'> {
  asChild?: boolean
}

export function BreadcrumbLink({ asChild, className, ...props }: Readonly<BreadcrumbLinkProps>) {
  const Comp = asChild ? Slot : 'a'
  return <Comp className={cn('transition-colors hover:text-foreground', className)} {...props} />
}

export function BreadcrumbPage({ className, ...props }: React.ComponentProps<'span'>) {
  // No role/aria-disabled: this is the trail's current page, not a link that happens to be
  // disabled - `aria-current="page"` on a plain span is what actually communicates that.
  return (
    <span aria-current="page" className={cn('font-normal text-foreground', className)} {...props} />
  )
}

export function BreadcrumbSeparator({ className, ...props }: React.ComponentProps<'li'>) {
  // aria-hidden alone already removes the chevron from the accessibility tree; role="presentation"
  // on top of it was redundant.
  return (
    <li aria-hidden="true" className={cn('flex items-center', className)} {...props}>
      <ChevronRight className="size-3.5 rtl:rotate-180" />
    </li>
  )
}
