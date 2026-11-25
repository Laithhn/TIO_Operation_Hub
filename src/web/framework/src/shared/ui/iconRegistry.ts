import type { IconName } from 'lucide-react/dynamic'
import type { LucideIcon } from 'lucide-react'

/**
 * App-supplied synchronous icon registry, consulted by `DynamicIcon` before it falls back to
 * `lucide-react/dynamic`'s async per-icon import. Starts empty - the framework itself never
 * hardcodes an icon list (the server-driven menu's icon names are open-ended across
 * applications, so no fixed set could ever be complete without either bloating every app's
 * bundle with every lucide icon or guessing wrong for the next one).
 */
const registry = new Map<IconName, LucideIcon>()

/**
 * Registers statically-imported icon components so `DynamicIcon` can render them synchronously
 * instead of taking the async `lucide-react/dynamic` path, which flashes `null` for one render
 * on every mount - see `DynamicIcon`'s own comment for why that matters for a menu rendered from
 * server data.
 *
 * Call once from the application's entry point (alongside `initI18n`) with the icons its own
 * menu actually uses:
 *
 * ```ts
 * import { Home, Settings } from 'lucide-react'
 * import { registerIcons } from '@vitip/web-framework/ui'
 *
 * registerIcons({ home: Home, settings: Settings })
 * ```
 *
 * Safe to call more than once (e.g. once per feature slice) - later calls merge in rather than
 * replace. An icon name never registered still renders correctly via the async fallback; it just
 * keeps the one-render flash on its first-ever mount, same as before this registry existed. An
 * application can also register icons of its own under names lucide doesn't have, built with
 * lucide's `createLucideIcon` so they take the same size, stroke and colour props.
 */
export function registerIcons(
  // a lucide name, or the application's own (e.g. a custom domain icon) - `string & {}` keeps
  // the lucide names suggested
  icons: Partial<Record<IconName | (string & {}), LucideIcon>>,
): void {
  for (const [name, component] of Object.entries(icons)) {
    if (component) registry.set(name as IconName, component)
  }
}

/** Synchronous lookup - `undefined` when `name` hasn't been registered. */
export function getRegisteredIcon(name: IconName): LucideIcon | undefined {
  return registry.get(name)
}

/** Test-only: clears every registered icon so test files don't leak registrations into each
 * other via this shared module-level Map. */
export function clearIconRegistry(): void {
  registry.clear()
}
