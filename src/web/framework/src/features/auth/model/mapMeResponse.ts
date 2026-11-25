import type { TFunction } from 'i18next'
import type { User } from '@/entities/user'
import type { MenuNode } from '@/entities/menu'
import type { MeResponse } from './types'

export interface MappedMeResponse {
  user: User
  permissions: string[]
  menu: MenuNode[]
}

/**
 * Maps the wire-shaped `MeResponse` (`one-app`'s `MeDto` - every identity field nullable, since
 * they're derived from access-token claims that aren't guaranteed present) onto the app's own
 * User/permission/menu shapes. Shared by useAuthBootstrap and AuthCallbackRoute - the one place
 * this mapping happens, rather than duplicated inline in both.
 *
 * `roles` is deliberately dropped: useHasPermission/usePermissions and every MenuNode's
 * requiredPermission are rights-based. Roles are only the backend's input to rights resolution,
 * never a frontend concern.
 */
export function mapMeResponse(response: MeResponse, t: TFunction): MappedMeResponse {
  return {
    user: {
      id: response.subject ?? '',
      displayName:
        response.name ??
        response.preferredUsername ??
        response.email ??
        t('user.unknown', 'Unknown user'),
      email: response.email ?? '',
    },
    permissions: response.rights,
    menu: response.menu,
  }
}
