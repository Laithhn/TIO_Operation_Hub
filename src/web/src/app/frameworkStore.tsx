import { createContext, useContext, type ReactNode } from 'react';
import type { Store } from '@reduxjs/toolkit';
import { Provider } from 'react-redux';

/**
 * VITIP.ONE migration: pages not migrated yet run under LegacyScope, which puts the legacy VtWebGuiFramework store in context
 * for the old components. A framework widget that reads the framework's own store (BaseMap reads the theme, for example) is
 * wrapped in <WithFrameworkStore> to get the framework store back. Removed with LegacyScope (M8).
 */
export const FrameworkStoreContext = createContext<Store | null>(null);

export function WithFrameworkStore({ children }: { children: ReactNode }) {
  const store = useContext(FrameworkStoreContext);
  return store ? <Provider store={store}>{children}</Provider> : <>{children}</>;
}
