import { createContext } from 'react'
import type { RouteObject } from 'react-router'

/**
 * The application's authenticated page routes (the children of AppLayout's <Outlet />), made
 * available to the shell as a context rather than an import: the framework's AppLayout needs the
 * route table to resolve a pending navigation's `handle.Skeleton` via `matchRoutes`, but the table
 * itself belongs to the application (`app/router/appRoutes.ts`). `createFrameworkRouter` provides
 * it above RootLayout, so every top-level route - including CatchAllRoute's own AppLayout - sees
 * it. The empty default keeps a shell rendered outside the real router (tests) working: no route
 * matches, so no skeleton is resolved.
 */
export const AuthenticatedRoutesContext = createContext<RouteObject[]>([])
