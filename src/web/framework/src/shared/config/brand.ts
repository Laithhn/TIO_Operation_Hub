import { env } from './env'

/**
 * Single source for every brand/legal-entity string in the app. These are
 * deliberately NOT translated (same exception category as the header wordmark
 * - see the `i18next/no-literal-string` exclusions in eslint.config.js) and
 * NOT hardcoded at their call sites: rebranding this framework for another
 * product/client means editing this file (plus the `BrandLogo` image assets
 * in shared/ui and the APP_NAME runtime env var), not hunting string literals
 * across headers, footers, and login screens.
 */
export const brand = {
  /** Product name (footer end-side, document title). Runtime-configurable per
   * deployment via APP_NAME / VITE_APP_NAME - see shared/config/env.ts. */
  productName: env.appName,
  /** Legal entity shown next to the copyright mark in the footer. */
  companyName: 'Vitronic Machine Vision LLC',
  /** Two-tone header wordmark, rendered as `{name} {accent}` with the accent
   * span colored - see AppHeader's Wordmark. */
  wordmark: {
    name: 'ViTIP',
    accent: 'One',
  },
  /** Title on the login card. */
  loginTitle: 'ViTIP One Platform',
} as const
