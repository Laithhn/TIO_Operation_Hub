import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconButton } from '@/shared/ui'
import { useTheme } from '../lib/useTheme'

export function ThemeToggle({ className }: { className?: string }) {
  const { mode, toggle } = useTheme()
  const { t } = useTranslation()

  return (
    <IconButton
      aria-label={t('theme.toggle', 'Toggle theme')}
      onClick={toggle}
      className={className}
    >
      {mode === 'dark' ? <Sun /> : <Moon />}
    </IconButton>
  )
}
