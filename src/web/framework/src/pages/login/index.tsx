import { Navigate, useLocation, type Location } from 'react-router'
import { LoginRedirect } from '@/features/auth'
import { ThemeToggle, useTheme } from '@/features/theme-toggle'
import { LanguageSwitch } from '@/features/language-switch'
import { useAuthStatus } from '@/entities/user'
import { ROUTES } from '@/shared/config'

export default function LoginPage() {
  const { mode } = useTheme()
  const status = useAuthStatus()
  const location = useLocation()

  // An already-signed-in visitor has nothing to do here - send them where they were headed (the
  // `from` ProtectedRoute saved) or home. Only 'authenticated' triggers this: 'loading' (the boot
  // probe still running) must keep rendering the page, or a hard refresh of /login would flicker.
  // This is also what closes the loop for a static-session host (see useStaticSession): its
  // "logout" lands here already re-seeded, and goes straight back in.
  if (status === 'authenticated') {
    const from = (location.state as { from?: Location } | null)?.from?.pathname ?? ROUTES.home
    return <Navigate to={from} replace />
  }

  return (
    <div className="relative flex min-h-full flex-col overflow-hidden bg-background">
      {/* background effect layers - plain CSS, all built from existing brand colors at low alpha */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/8 via-background to-secondary/8" />
      <div
        className="pointer-events-none absolute inset-0 animate-pulse opacity-40 [background-image:linear-gradient(rgba(0,179,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(0,179,255,0.04)_1px,transparent_1px)] [background-size:60px_60px]"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute left-[15%] top-[25%] size-2 animate-pulse rounded-full bg-primary/30 shadow-lg shadow-primary/50"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute right-[20%] top-[45%] size-1.5 animate-pulse rounded-full bg-secondary/30 shadow-lg shadow-secondary/50 delay-500"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute bottom-[30%] left-[30%] size-1.5 animate-pulse rounded-full bg-primary/30 shadow-lg shadow-primary/50 delay-1000"
        aria-hidden
      />

      <div className="relative z-20 flex items-center justify-end gap-2 p-4">
        <LanguageSwitch />
        <ThemeToggle />
      </div>
      <div className="relative z-10 flex flex-1 items-center justify-center p-4">
        <LoginRedirect mode={mode} />
      </div>
    </div>
  )
}
