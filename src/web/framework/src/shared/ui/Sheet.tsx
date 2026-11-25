import * as React from 'react'
import * as DialogPrimitive from '@radix-ui/react-dialog'
import { cn } from '@/shared/lib'
import { DialogCloseButton } from './Dialog'

/**
 * Edge-anchored slide-in panel (a "drawer") - built on the same Radix Dialog
 * primitive as Dialog.tsx, so it gets focus-trapping, ESC/outside-click-to-close,
 * and scroll-lock for free. Used for the mobile nav drawer (see SideMenu.tsx),
 * but generic - reusable for any future off-canvas panel (filters, notifications).
 */
export const Sheet = DialogPrimitive.Root
export const SheetTrigger = DialogPrimitive.Trigger
export const SheetClose = DialogPrimitive.Close

export const SheetOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      'fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
      className,
    )}
    {...props}
  />
))
SheetOverlay.displayName = DialogPrimitive.Overlay.displayName

export const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <SheetOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'fixed inset-y-0 start-0 z-50 flex h-full w-72 max-w-[80vw] flex-col gap-4',
        'border-e border-border bg-popover text-popover-foreground p-4 shadow-lg',
        'data-[state=open]:animate-in data-[state=closed]:animate-out',
        // logical (start-anchored) slide direction - RTL support needs an explicit override
        // since CSS transforms don't auto-flip with `dir` the way logical properties do.
        'data-[state=closed]:slide-out-to-left rtl:data-[state=closed]:slide-out-to-right',
        'data-[state=open]:slide-in-from-left rtl:data-[state=open]:slide-in-from-right',
        className,
      )}
      {...props}
    >
      {children}
      <DialogCloseButton />
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
))
SheetContent.displayName = DialogPrimitive.Content.displayName
