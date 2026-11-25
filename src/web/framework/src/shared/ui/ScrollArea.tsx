import * as React from 'react'
import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area'
import { cn } from '@/shared/lib'

/**
 * A JS-rendered scrollbar (real DOM elements, not the browser's native
 * ::-webkit-scrollbar) — Radix needs `ScrollBar` mounted for the viewport to
 * scroll. The thumb is visually hidden to match theme.css's global native
 * scrollbar hide; wheel / touch / keyboard scrolling still work.
 */
export interface ScrollAreaProps extends React.ComponentPropsWithoutRef<
  typeof ScrollAreaPrimitive.Root
> {
  /** Ref to the actual scrolling element (Radix's Viewport), for a caller that needs to read/set
   *  scroll position - the Root this component's own `ref` points to never scrolls itself. */
  viewportRef?: React.Ref<HTMLDivElement>
}

export const ScrollArea = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.Root>,
  ScrollAreaProps
>(({ className, children, viewportRef, ...props }, ref) => (
  <ScrollAreaPrimitive.Root ref={ref} className={cn('overflow-hidden', className)} {...props}>
    <ScrollAreaPrimitive.Viewport ref={viewportRef} className="size-full rounded-[inherit]">
      {children}
    </ScrollAreaPrimitive.Viewport>
    {/* Keep ScrollBar mounted (Radix scroll wiring) but invisible — styles only, not logic. */}
    <ScrollBar className="pointer-events-none w-0 border-0 p-0 opacity-0" />
    <ScrollAreaPrimitive.Corner />
  </ScrollAreaPrimitive.Root>
))
ScrollArea.displayName = ScrollAreaPrimitive.Root.displayName

export const ScrollBar = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
>(({ className, orientation = 'vertical', ...props }, ref) => (
  <ScrollAreaPrimitive.ScrollAreaScrollbar
    ref={ref}
    orientation={orientation}
    className={cn(
      'flex touch-none select-none transition-colors',
      orientation === 'vertical' && 'h-full w-1.5 p-px',
      orientation === 'horizontal' && 'h-1.5 flex-col p-px',
      className,
    )}
    {...props}
  >
    <ScrollAreaPrimitive.ScrollAreaThumb className="relative flex-1 rounded-full bg-primary/70 transition-colors hover:bg-primary" />
  </ScrollAreaPrimitive.ScrollAreaScrollbar>
))
ScrollBar.displayName = ScrollAreaPrimitive.ScrollAreaScrollbar.displayName
