import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merge Tailwind classes, resolving conflicts (later class wins) - use in every shared/ui component. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
