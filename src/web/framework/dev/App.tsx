import { RouterProvider } from 'react-router/dom'
import { AppProviders, createFrameworkRouter, createFrameworkStore, pageRoute } from '@/app'
import WelcomePageSkeleton from '@/pages/welcome/Skeleton'
import UiComponentsPageSkeleton from '@/pages/ui-components/Skeleton'
import { hostSession } from './session'

// The framework composed exactly the way an application composes it (store factory, router
// factory, AppProviders) - except that the session is static (see session.ts) and the two pages
// are the framework's own.
const store = createFrameworkStore()

const router = createFrameworkRouter({
  authenticatedRoutes: [
    pageRoute({ page: () => import('@/pages/welcome'), Skeleton: WelcomePageSkeleton }),
    pageRoute({
      path: 'ui-components',
      page: () => import('@/pages/ui-components'),
      Skeleton: UiComponentsPageSkeleton,
    }),
  ],
})

export function HostApp() {
  return (
    <AppProviders store={store} staticSession={hostSession}>
      <RouterProvider router={router} />
    </AppProviders>
  )
}
