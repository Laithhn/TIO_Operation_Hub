/** Up to 2 uppercase initials from a display name (e.g. "Ali Hassan" -> "AH") - shared by every
 * avatar-with-fallback surface (the header account menu, the mobile drawer identity card) so
 * they can't drift. */
export function getInitials(name: string | undefined): string | undefined {
  return name
    ?.split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}
