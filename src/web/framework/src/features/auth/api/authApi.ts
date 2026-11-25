import { baseApi } from '@/shared/api'
import type { MeResponse } from '../model/types'

// Not exported: only the generated hook below is part of this feature's public API
// (see ../index.ts) - nothing outside this file needs the raw injected-endpoints object.
const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    // Called once at app boot (useAuthBootstrap, after authClient.getUser() confirms a session
    // exists) and again right after the OIDC callback completes (AuthCallbackRoute). There is no
    // login/logout mutation here - both are OIDC redirects to Keycloak, handled entirely by
    // shared/api/authClient.ts, not RTK Query calls.
    getCurrentUser: builder.query<MeResponse, void>({
      query: () => ({ url: '/me' }),
      providesTags: ['User', 'Menu', 'Permissions'],
    }),
  }),
})

export const { useGetCurrentUserQuery, useLazyGetCurrentUserQuery } = authApi
