import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Whether the user has requested reduced motion at the OS/browser level. Nothing in this repo
 * handles this media query yet - `shared/ui/BrandPulseRail` is the first consumer (its perpetual
 * heartbeat, staggered roll-out, and one-shot camera flash all need to be suppressible), but it
 * lives here rather than local to that component since `BrandLoader`/`FloatingNavMenu`/the map
 * marker pulse are all equally plausible future consumers - the Component reuse hard rule's
 * "extract at first use" applies to hooks the same as components.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia(QUERY).matches)

  useEffect(() => {
    const mql = window.matchMedia(QUERY)
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches)
    mql.addEventListener('change', onChange)
    return () => mql.removeEventListener('change', onChange)
  }, [])

  return reduced
}
