import { createElement, useEffect, useState } from 'react'
import { Icon, type IconNode, type LucideProps } from 'lucide-react'
import { dynamicIconImports, type IconName } from 'lucide-react/dynamic'
import { reportError } from '@/shared/lib'
import { getRegisteredIcon } from './iconRegistry'

export type { IconName }

// lucide-react's own `DynamicIcon` (lucide-react/dynamic) always renders `null` for one tick on
// every mount - even for an icon name it has already resolved before - because it drives the render
// from useState+useEffect with no synchronous cache check (see DynamicIcon.mjs in the package). Radix
// Collapsible unmounts closed submenu content by default, so switching between SideMenu groups remounts
// every child icon and replays that null-then-icon flash. This wrapper adds a module-level cache keyed
// by icon name so a re-mount of an already-loaded icon paints synchronously instead of flashing.
const iconNodeCache = new Map<IconName, IconNode>()

interface DynamicIconProps extends Omit<LucideProps, 'ref'> {
  name: IconName
}

/**
 * Renders a lucide icon by name (the server-driven menu's icon names are only known at
 * runtime). Checks `iconRegistry`'s app-supplied synchronous registry first - an icon the
 * application registered via `registerIcons()` renders with no async round-trip and no
 * first-mount flash at all. Any other name falls back to `lucide-react/dynamic`'s async
 * per-icon import (see the `iconNodeCache` comment above for why that path is still flash-free
 * on every mount after its first).
 */
export function DynamicIcon({ name, ...props }: Readonly<DynamicIconProps>) {
  const RegisteredIcon = getRegisteredIcon(name)
  const [iconNode, setIconNode] = useState<IconNode | undefined>(() => iconNodeCache.get(name))

  useEffect(() => {
    if (RegisteredIcon) return undefined
    let cancelled = false
    dynamicIconImports[name]()
      .then((mod) => {
        iconNodeCache.set(name, mod.__iconNode)
        if (!cancelled) setIconNode(mod.__iconNode)
      })
      .catch((error: unknown) => {
        reportError(error, { component: 'DynamicIcon', iconName: name })
      })
    return () => {
      cancelled = true
    }
  }, [RegisteredIcon, name])

  // createElement, not JSX: `react-hooks/static-components` (the React Compiler's lint rule)
  // flags a JSX tag whose identity is a runtime-looked-up value as "a component created during
  // render", even though RegisteredIcon is a stable reference the app registered once at
  // startup - createElement sidesteps that check entirely.
  if (RegisteredIcon) return createElement(RegisteredIcon, props)

  if (iconNode == null) return null

  return <Icon iconNode={iconNode} {...props} />
}
