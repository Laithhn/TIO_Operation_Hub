import {
  combineReducers,
  configureStore,
  type Middleware,
  type Reducer,
  type ReducersMapObject,
  type StateFromReducersMapObject,
} from '@reduxjs/toolkit'
import { baseApi } from '@/shared/api'
import { userReducer } from '@/entities/user'
import { menuReducer } from '@/entities/menu'
import { permissionReducer } from '@/entities/permission'
import { brandingReducer } from '@/entities/branding'
import { themeReducer } from '@/features/theme-toggle'
import { focusModeReducer } from '@/features/focus-mode'
import { menuStyleReducer } from '@/features/nav-menu-style'
import { navDockReducer } from '@/features/nav-dock'
import { navDomainReducer } from '@/features/visible-menu'
import { rtkQueryErrorLogger } from './rtkQueryErrorLogger'

/**
 * Every slice the framework's own shell needs (auth/session, the server-driven menu and
 * permissions, theme/focus/menu-style UI preferences) plus RTK Query's `baseApi`. An application
 * never lists these itself - it gets them by building its store through `createFrameworkStore`,
 * so a slice the framework adds later reaches every app without an app-side change.
 */
const frameworkReducers = {
  [baseApi.reducerPath]: baseApi.reducer,
  user: userReducer,
  menu: menuReducer,
  permission: permissionReducer,
  branding: brandingReducer,
  theme: themeReducer,
  focusMode: focusModeReducer,
  menuStyle: menuStyleReducer,
  navDock: navDockReducer,
  navDomain: navDomainReducer,
}

/** The state shape every framework component can rely on, whatever the application adds on top. */
export type FrameworkRootState = StateFromReducersMapObject<typeof frameworkReducers>

export interface CreateFrameworkStoreOptions<R extends ReducersMapObject> {
  /** The application's own slice reducers, merged alongside the framework's. */
  reducers?: R
  /** Application middleware, appended after the framework's (`baseApi.middleware` + error logger). */
  middleware?: Middleware[]
}

/**
 * Builds the Redux store for an application on this framework: the framework's reducers and
 * middleware are always present, the application's are merged in via `options`. Both the real
 * app store and the test-utils store come from here, so the two can't drift apart (they used to
 * be two hand-maintained `configureStore` calls that a test had to compare).
 */
export function createFrameworkStore<R extends ReducersMapObject = Record<never, never>>({
  reducers,
  middleware = [],
}: CreateFrameworkStoreOptions<R> = {}) {
  // The combined state type is stated once, explicitly: letting configureStore reverse-infer it from
  // a reducer map that still contains the generic `R` collapses the application slices to `any`
  // (and derails its middleware-tuple inference with it). The `unknown` hop is deliberate - while
  // `R` is unresolved, both sides are deferred conditional types TS refuses to relate directly, even
  // though the runtime value is exactly the combined reducer of that map.
  type StoreState = FrameworkRootState & StateFromReducersMapObject<R>
  const reducer = combineReducers({
    ...frameworkReducers,
    ...(reducers ?? ({} as R)),
  }) as unknown as Reducer<StoreState>

  return configureStore({
    reducer,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware, rtkQueryErrorLogger, ...middleware),
  })
}
