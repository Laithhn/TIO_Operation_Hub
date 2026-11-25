import { useEffect, useRef } from 'react'
import { reportError } from '../errorReporting/reportError'

/**
 * Shared localStorage persistence for pure UI preferences - never a credential (the OWASP
 * no-token-persistence rule in CLAUDE.md's Auth section still applies; access tokens stay in
 * `shared/api/tokenStorage.ts`, in memory). This file carries the one deliberate
 * `no-restricted-globals`/`no-restricted-properties` eslint override for that, the same pattern
 * `authClient.ts` uses for the OIDC PKCE state store - see eslint.config.js.
 *
 * Ported from an audit of VITRONIC's legacy VtWebGuiFramework's `StorageItf`: debounced
 * write-behind persistence (so a fast-changing preference doesn't hammer localStorage on every
 * change) and a reserved-key registry (so two features can never silently clobber the same
 * storage key). `theme-toggle`/`nav-menu-style` are the first two consumers - see
 * `themeSlice.ts`/`useTheme.ts` and `menuStyleSlice.ts`/`useMenuStyle.ts`.
 */

const claimedKeys = new Set<string>()

/**
 * Claims a storage key for the lifetime of the module graph. A second caller reusing the same
 * key is a real bug (one feature silently overwriting another's persisted value), so this throws
 * in development; in production it reports instead of taking the app down over a diagnostic.
 * Call once, at slice module top-level - see `themeSlice.ts` for the pattern.
 *
 * `isDev` defaults to `import.meta.env.DEV` and exists as a parameter (rather than reading the
 * env inline) so a test can exercise the production branch directly - `import.meta.env.DEV` is
 * inlined at build/transform time in a regular source module, which `vi.stubEnv` cannot reach
 * from a separate test module.
 */
export function claimStorageKey(key: string, isDev: boolean = import.meta.env.DEV): void {
  if (claimedKeys.has(key)) {
    const message = `persistedStorage: storage key "${key}" is already claimed by another feature - pick a distinct key.`
    if (isDev) {
      throw new Error(message)
    }
    reportError(new Error(message))
    return
  }
  claimedKeys.add(key)
}

/**
 * Reads and validates a persisted value, falling back to `fallback` when the key is absent,
 * fails `isValid`, or storage is unreachable (a private-browsing/blocked-storage read throws,
 * not just returns null - caught here so a locked-down browser degrades to the default instead
 * of crashing at module load).
 */
export function readPersisted<T extends string>(
  key: string,
  isValid: (value: string) => value is T,
  fallback: T,
): T {
  if (typeof window === 'undefined') return fallback

  try {
    const stored = window.localStorage.getItem(key)
    return stored !== null && isValid(stored) ? stored : fallback
  } catch {
    return fallback
  }
}

/**
 * Debounced write-behind persistence for a piece of state a Redux slice already owns - the slice
 * stays the single source of truth (read it, never localStorage, to learn the current value);
 * this hook is a side channel that mirrors it into storage. Call from the feature's `use<X>()`
 * hook in place of a hand-rolled `useEffect(() => localStorage.setItem(...), [value])`.
 */
export function usePersistedWrite(
  key: string,
  value: string,
  { debounceMs = 0 }: { debounceMs?: number } = {},
): void {
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => {
    const write = () => {
      try {
        window.localStorage.setItem(key, value)
      } catch {
        // Storage full or blocked (private browsing) - a UI preference is safe to drop silently
        // rather than surfacing an error for a non-critical write.
      }
    }

    if (debounceMs <= 0) {
      write()
      return
    }

    clearTimeout(timeoutRef.current)
    timeoutRef.current = setTimeout(write, debounceMs)
    return () => clearTimeout(timeoutRef.current)
  }, [key, value, debounceMs])
}
