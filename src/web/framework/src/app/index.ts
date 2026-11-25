/**
 * The framework's application-composition API (`@vitip/web-framework/app`): everything an
 * application's own `src/app` needs to assemble itself on the framework's shell - see one-web's
 * `src/app/{App.tsx,model/index.ts,router/index.tsx}` for the canonical three-file usage.
 */
export { AppProviders } from './composition/AppProviders'
export type { StaticSession } from '@/features/auth'
export { ErrorBoundary } from './composition/ErrorBoundary'
export { createFrameworkStore } from './model'
export type { CreateFrameworkStoreOptions, FrameworkRootState } from './model'
export { createFrameworkRouter } from './router/createFrameworkRouter'
export type { CreateFrameworkRouterOptions } from './router/createFrameworkRouter'
export { pageRoute } from './router/pageRoute'
export type { PageRouteConfig, RouteHandle } from './router/pageRoute'
export { AuthenticatedRoutesContext } from './router/routesContext'
