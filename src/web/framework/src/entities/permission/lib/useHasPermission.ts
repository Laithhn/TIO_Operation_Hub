import { useSelector } from 'react-redux'
import type { PermissionState } from '../model/permissionSlice'

/**
 * Typed against the minimal slice shape (not the full RootState) so this
 * entity has no dependency on app/model - any state object containing a
 * `permission` key satisfies it structurally, RootState included.
 */
type StateWithPermission = { permission: PermissionState }

/** Pass `undefined` for "always visible, no permission required" - always calls the hook, never conditionally. */
export function useHasPermission(permissionKey: string | undefined): boolean {
  return useSelector((state: StateWithPermission) =>
    permissionKey ? state.permission.permissions.includes(permissionKey) : true,
  )
}

export function useHasAnyPermission(permissionKeys: string[]): boolean {
  return useSelector((state: StateWithPermission) =>
    permissionKeys.some((key) => state.permission.permissions.includes(key)),
  )
}

/**
 * The raw granted-permission list - for consumers that need to filter a whole
 * collection in one pass (e.g. FloatingNavMenu, whose arc layout math needs the
 * final visible count up front) rather than a per-item useHasPermission call.
 */
export function usePermissions(): string[] {
  return useSelector((state: StateWithPermission) => state.permission.permissions)
}
