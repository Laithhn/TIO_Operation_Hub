import { useNavigation } from 'react-router'
import { cn } from '@/shared/lib'

/** Thin top bar shown while a route transition (lazy chunk / loader) is in flight. */
export function PageProgressBar() {
  const navigation = useNavigation()
  const isLoading = navigation.state !== 'idle'

  return (
    <div
      role="progressbar"
      aria-hidden={!isLoading}
      className={cn(
        'fixed inset-x-0 top-0 z-100 h-0.5 origin-left bg-accent transition-transform duration-300',
        isLoading ? 'scale-x-100 animate-pulse' : 'scale-x-0',
      )}
    />
  )
}
