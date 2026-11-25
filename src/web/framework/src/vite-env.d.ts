/// <reference types="vite/client" />

/**
 * Host contract: the application's vite.config.ts injects this via `define` from its own
 * package.json "version" (see AppFooter). The framework only declares the ambient type.
 */
declare const __APP_VERSION__: string
