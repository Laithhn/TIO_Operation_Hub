import { useEffect, useMemo, useRef } from 'react';
import { RouterProvider } from 'react-router/dom';
import { AppProviders, createFrameworkRouter, createFrameworkStore } from '@vitip/web-framework/app';
import { useAuthStatus } from '@vitip/web-framework/entities/user';
import i18n from '@vitip/web-framework/i18n';
import { BrandLoaderScreen } from '@vitip/web-framework/ui';
import { signOut } from '../api';
import { hubRoutes } from '../App';
import { setDisplayZone } from '../format';
import { useMe, type Me } from '../hooks';
import { ErrorBox } from '../ui/kit';
import { APP_NAMESPACE } from './i18n';
import { ConfigRailTop } from './ConfigRailTop';
import { FooterStatus } from './FooterStatus';
import { FrameworkStoreContext } from './frameworkStore';
import { menuLabels, toStaticSession } from './session';

/**
 * Decision D-M1: the framework's logout only clears its own state (its auth client is inert, see vite.config.ts). When the
 * signed-in user turns unauthenticated, the person chose "Sign out" in the framework's account menu: end the hub session too.
 */
function HubSignOutBridge() {
  const status = useAuthStatus();
  const signedIn = useRef(false);
  useEffect(() => {
    if (status === 'authenticated') signedIn.current = true;
    else if (signedIn.current) { signedIn.current = false; void signOut(); }
  }, [status]);
  return null;
}

/**
 * WCAG 2.4.1: the first stop of the keyboard, as in the old shell (the framework layout has none). Shown only while focused; it moves
 * focus to the page (<main>), past the header, the top navigation and the section rail.
 */
function SkipLink() {
  return (
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-[100] focus:bg-background focus:px-3 focus:py-2 focus:text-foreground focus:outline-2 focus:outline-ring"
      onClick={e => {
        const main = document.querySelector('main');
        if (!main) return;
        e.preventDefault();
        main.tabIndex = -1;
        main.focus();
      }}>Skip to content</a>
  );
}

function SignedIn({ me }: { me: Me }) {
  // One store and router per sign-in: nothing of a previous session's state survives a sign-out (the page reloads anyway).
  const store = useMemo(() => createFrameworkStore(), []);
  const router = useMemo(() => createFrameworkRouter({ authenticatedRoutes: hubRoutes, footerStatus: <FooterStatus />, sectionRailTop: view => <ConfigRailTop view={view} /> }), []);
  // The session only changes when the rights or the menu do (GET /me is polled every 15 s).
  const key = JSON.stringify([me.id, me.displayName, me.rights, me.menu]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const session = useMemo(() => toStaticSession(me), [key]);
  // The server's menu labels are the English texts of the menu's labelKeys; Arabic uses them as placeholders (decision D-M4).
  useMemo(() => {
    const labels = menuLabels(me.menu);
    for (const lng of ['en', 'ar']) i18n.addResourceBundle(lng, APP_NAMESPACE, labels, true, false);
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <FrameworkStoreContext.Provider value={store}>
    <AppProviders store={store} staticSession={session}>
      <HubSignOutBridge />
      <SkipLink />
      <RouterProvider router={router} />
    </AppProviders>
    </FrameworkStoreContext.Provider>
  );
}

/** The signed-in application: the hub's session from GET /me, then the VITIP.ONE shell around the hub's pages. */
export function FrameworkApp() {
  const me = useMe();
  // Set during render (not in an effect) so pages opened directly already show and parse times in the user's zone.
  setDisplayZone(me.data?.timeZone);
  if (me.data?.app.mustChangePassword) { location.replace('/account/password'); return null; }
  // A 401 sends the browser to /login (api.ts); anything else is shown on the loading screen's place.
  // The server's explanation (no access, account deactivated...) as before the migration; a failure offers Try again.
  if (me.error) return <div className="p-6"><ErrorBox error={me.error} /></div>;
  if (!me.data) return <div className="h-screen"><BrandLoaderScreen mode="light" /></div>;
  return <SignedIn me={me.data} />;
}
