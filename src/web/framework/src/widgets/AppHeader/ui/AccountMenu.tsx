import { useTranslation } from 'react-i18next'
import { Languages, LogOut, Moon, Sun, User as UserIcon } from 'lucide-react'
import {
  Avatar,
  AvatarFallback,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/shared/ui'
import { languages } from '@/shared/i18n'
import { useTheme } from '@/features/theme-toggle'
import { useBranding } from '@/entities/branding'
import { useLogout } from '@/features/auth'
import { getInitials, useCurrentUser } from '@/entities/user'

/**
 * The avatar's popup: who's signed in, then the per-user settings - light/dark theme and the
 * language - and Log out. Replaces the header's separate theme button and language select, so the
 * header stays small on every screen (it shows on phones too).
 */
export function AccountMenu() {
  const { t, i18n } = useTranslation()
  const user = useCurrentUser()
  const { logout } = useLogout()
  const { mode, toggle } = useTheme()
  const initials = getInitials(user?.displayName)
  const isDark = mode === 'dark'
  // A published brand can show the user's name by the avatar, and keep everyone on its theme.
  const branding = useBranding()
  const canChangeTheme = branding?.canChangeTheme ?? true

  // Only while signed in - the header also renders during the boot-time session check.
  if (!user) return null

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('header.accountMenu', 'Account menu')}
        className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-center gap-2">
          {branding?.showUserName && user.displayName && (
            <span className="hidden max-w-40 truncate text-sm text-[var(--header-fg)] md:inline">
              {user.displayName}
            </span>
          )}
          <Avatar className="size-8 border border-white/30">
            <AvatarFallback>{initials ?? <UserIcon className="size-3.5" />}</AvatarFallback>
          </Avatar>
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {user.displayName && (
          <>
            <DropdownMenuLabel className="truncate">{user.displayName}</DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        )}
        {/* Stays open after switching, so the new theme can be seen straight away. Hidden when the
            published brand keeps everyone on its theme. */}
        {canChangeTheme && (
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault()
              toggle()
            }}
          >
            {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
            {isDark ? t('theme.light', 'Light mode') : t('theme.dark', 'Dark mode')}
          </DropdownMenuItem>
        )}
        <DropdownMenuSub>
          {/* gap-2: DropdownMenuItem has it built in, the sub-trigger doesn't. */}
          <DropdownMenuSubTrigger className="gap-2">
            <Languages className="size-4" />
            {t('language.title', 'Language')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup
              value={i18n.language}
              onValueChange={(code) => void i18n.changeLanguage(code)}
            >
              {languages.map((language) => (
                <DropdownMenuRadioItem key={language.code} value={language.code}>
                  {language.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logout()}>
          <LogOut className="size-4" />
          {t('auth.logout', 'Log out')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
