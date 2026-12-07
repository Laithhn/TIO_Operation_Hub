// Global styles, in order: the VITIP.ONE framework (Tailwind theme, tokens, fonts), then - for pages not migrated yet - the
// legacy VtWebGuiFramework base sheet and the hub kit in the lower `legacy` cascade layer (styles/legacy.scss). The legacy sheets are removed with the last module (MIGRATION_PLAN.md, M8).
import './styles/layers.css';
import '@vitip/web-framework/styles/global.css';
import './styles/legacy.scss';
import './styles/legacy-scope.css';
// M3 part 3: the shared legacy classes (.btn, .linkbtn, .panel, .notice, .input) take the framework look (components layer).
import './styles/framework-bridge.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { RouterProvider } from 'react-router/dom';
import { brand } from '@vitip/web-framework/config';
import { initI18n } from '@vitip/web-framework/i18n';
import { installGlobalErrorReporting } from '@vitip/web-framework/lib';
import { Toaster } from '@vitip/web-framework/ui';
import { ApiError } from './api';
import { createSignInRouter, SIGN_IN_PATHS } from './App';
import { appNamespaceLoaders } from './app/i18n';
import { FrameworkApp } from './app/FrameworkApp';
import { startSession } from './app/keycloakSession';
import { ToastProvider } from './ui/kit';
import { createVtStore } from './vt/store';

// A118: searchable dropdowns load in their own small chunk, so the entry chunk stays inside its budget.
const SelectSearch = lazy(() => import('./ui/SelectSearch').then(m => ({ default: m.SelectSearch })));

installGlobalErrorReporting();
// Not awaited: every framework t() call carries a default string, so rendering does not wait for a locale chunk.
void initI18n({ loaders: appNamespaceLoaders });
document.title = brand.productName;

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 15_000, refetchOnWindowFocus: true, retry: (n, e) => !(e instanceof ApiError && e.status < 500) && n < 2 }
  }
});

// Decision D-M1: the hub's own sign-in screens run outside the framework (there is no session yet); everything else runs in
// the VITIP.ONE shell once GET /me has answered. Sign-in and sign-out are full page loads, so the choice is made once here.
// A131: in Keycloak mode the session is settled first (callback, existing session, or off to Keycloak, which renders nothing).
const signInScreen = SIGN_IN_PATHS.some(p => location.pathname === p || location.pathname.startsWith(p + '/'));

// The legacy VtWebGuiFramework store (i18n, storage, viewport) must be ready before its components render (until M8).
Promise.all([startSession(signInScreen), createVtStore()]).then(([start, vtStore]) => {
  if (start === 'redirecting') return;
  const signingIn = start === 'sign-in-screens';
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Provider store={vtStore}>
        <QueryClientProvider client={queryClient}>
          <ToastProvider>
            {/* Inside the shell the framework's AppProviders mounts the toaster; the sign-in screens need their own. */}
            {signingIn ? <><div className="legacy-page"><RouterProvider router={createSignInRouter()} /></div><Toaster /></> : <FrameworkApp />}
            <Suspense fallback={null}><SelectSearch /></Suspense>
          </ToastProvider>
        </QueryClientProvider>
      </Provider>
    </StrictMode>
  );
}).catch((e: unknown) => {
  document.getElementById('root')!.textContent = `The user interface could not start: ${e instanceof Error ? e.message : String(e)}`;
});
