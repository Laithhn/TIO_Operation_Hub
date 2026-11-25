import { useEffect, type ReactNode } from 'react'
import type { Store } from '@reduxjs/toolkit'
import { Provider, useDispatch } from 'react-redux'
import { DirectionProvider } from '@radix-ui/react-direction'
import { useTranslation } from 'react-i18next'
import type { FrameworkRootState } from '@/app/model'
import { TooltipProvider, Toaster } from '@/shared/ui'
import {
  useAuthLogoutListener,
  useAuthBootstrap,
  useStaticSession,
  type StaticSession,
} from '@/features/auth'
import { setMode, useTheme } from '@/features/theme-toggle'
import { useBrandingEffect, usePublishedBranding } from '@/entities/branding'
import { getLanguage, languages } from '@/shared/i18n'
import { resolveBrandTheme } from '@/shared/lib'
import { ErrorBoundary } from './ErrorBoundary'

function AuthLogoutListener() {
  useAuthLogoutListener()
  return null
}

// Mounted above the router so the session-rehydration check (see
// useAuthBootstrap) runs once per app load regardless of which route the
// user lands/refreshes on, including /login.
function AuthBootstrap() {
  useAuthBootstrap()
  return null
}

// The API-free alternative to AuthBootstrap (see useStaticSession): the host hands the session
// in, nothing is probed or fetched.
function StaticSessionBootstrap({ session }: Readonly<{ session: StaticSession }>) {
  useStaticSession(session)
  return null
}

// Applies data-theme to <html> on every route, not just ones that render
// AppHeader - otherwise dark mode would never take effect on e.g. /login.
function ThemeEffect() {
  useTheme()
  return null
}

// Applies the organisation's published brand (colours, favicon) on every route, like the theme.
// A brand that locks the theme moves everyone onto its mode as soon as it's published.
function BrandingEffect() {
  useBrandingEffect()
  const brand = usePublishedBranding()
  const dispatch = useDispatch()
  const lockedMode = brand && !brand.canChangeTheme ? resolveBrandTheme(brand.defaultTheme) : null
  useEffect(() => {
    if (lockedMode) dispatch(setMode(lockedMode))
  }, [lockedMode, dispatch])
  return null
}

interface AppProvidersProps {
  /**
   * The application's store, built with `createFrameworkStore` (`@/app/model`) so it carries every
   * framework slice - passed in rather than imported, since the framework can't know which
   * application slices sit alongside its own.
   */
  store: Store<FrameworkRootState>
  /**
   * Run with this fixed user/permissions/menu instead of the OIDC session probe + `GET /me` -
   * for a host with no identity provider and no API behind it (the framework's own `dev/` host).
   * An application never sets this.
   */
  staticSession?: StaticSession
  children: ReactNode
}

export function AppProviders({ store, staticSession, children }: Readonly<AppProvidersProps>) {
  // Radix primitives (ScrollArea, Dialog/Sheet, Collapsible, Select, ...) default their
  // internal `dir` to "ltr" unless wrapped in a DirectionProvider - without this, their
  // rendered DOM nodes hardcode dir="ltr" regardless of <html dir="rtl">, silently
  // re-flipping flex layout back to LTR inside every Radix component (found via the
  // sidebar's icon/chevron/bullet positions staying LTR in Arabic).
  const { i18n } = useTranslation()
  const dir = (getLanguage(i18n.language) ?? languages[0]).isRtl ? 'rtl' : 'ltr'

  return (
    <ErrorBoundary>
      <Provider store={store}>
        <DirectionProvider dir={dir}>
          <TooltipProvider>
            {staticSession ? <StaticSessionBootstrap session={staticSession} /> : <AuthBootstrap />}
            <AuthLogoutListener />
            <ThemeEffect />
            <BrandingEffect />
            {children}
            <Toaster />
          </TooltipProvider>
        </DirectionProvider>
      </Provider>
    </ErrorBoundary>
  )
}
