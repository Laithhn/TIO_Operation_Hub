import { Maximize2, Minimize2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconButton } from '@/shared/ui'
import { useFocusMode } from '../lib/useFocusMode'

export function FocusModeToggle({ className }: { className?: string }) {
  const { isActive, toggle } = useFocusMode()
  const { t } = useTranslation()

  return (
    <IconButton
      aria-label={
        isActive
          ? t('header.exitFullScreen', 'Exit full screen')
          : t('header.enterFullScreen', 'Enter full screen')
      }
      onClick={toggle}
      className={className}
    >
      {isActive ? <Minimize2 /> : <Maximize2 />}
    </IconButton>
  )
}
