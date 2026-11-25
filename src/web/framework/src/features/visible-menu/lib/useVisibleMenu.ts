import { useMemo } from 'react'
import { useMenu, type MenuNode } from '@/entities/menu'
import { usePermissions } from '@/entities/permission'

/** True if `node` requires no permission, or the caller holds the one it requires. */
export function isMenuNodePermitted(node: MenuNode, permissions: string[]): boolean {
  return !node.requiredPermission || permissions.includes(node.requiredPermission)
}

/**
 * The store-driven menu, filtered to only the nodes the caller currently holds permission for.
 * Every nav surface (SideMenu's MenuItem, FloatingNavMenu, TopNavMenu) needs this exact filter,
 * composed from two entities (`menu` + `permission`) that can't import each other directly under
 * FSD's layer-direction rule - a `features` slice is the lowest layer allowed to combine them.
 * Extracted here so a third copy doesn't reappear at the next call site (see CLAUDE.md's
 * duplication-at-first-use rule). Filters top-level nodes only; a nested MenuItem/TopNavMenu
 * submenu item still calls `isMenuNodePermitted` itself for its own gate.
 */
export function useVisibleMenu(): MenuNode[] {
  const items = useMenu()
  const permissions = usePermissions()

  return useMemo(
    () => items.filter((node) => isMenuNodePermitted(node, permissions)),
    [items, permissions],
  )
}
