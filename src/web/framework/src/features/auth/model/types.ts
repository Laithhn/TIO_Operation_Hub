import type { MenuNode } from '@/entities/menu'

/**
 * Wire shape of `GET /me` (`one-app`'s `MeDto`) - identity claims, flattened Keycloak roles,
 * resolved AAP rights, and the caller's rights-filtered navigation menu. All identity fields are
 * nullable: the backend derives them from the access token's claims, none of which are guaranteed
 * present. Called once at app boot (see useAuthBootstrap) to rehydrate a session after a page
 * reload wipes the in-memory access token, and again right after the OIDC callback completes (see
 * AuthCallbackRoute). `roles` is intentionally unused by the frontend - see mapMeResponse.ts.
 */
export interface MeResponse {
  subject: string | null
  preferredUsername: string | null
  name: string | null
  email: string | null
  roles: string[]
  rights: string[]
  menu: MenuNode[]
}
