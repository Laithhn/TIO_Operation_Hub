import type { NamespaceLoader } from '@vitip/web-framework/i18n';

/**
 * The hub's own i18n namespace on top of the framework's `common` one. Its texts are English in both locales for now
 * (decision D-M4: Arabic placeholders, translation later). The menu labels are added at run time from GET /me.
 */
export const APP_NAMESPACE = 'app';

export const appNamespaceLoaders: Record<string, NamespaceLoader> = {
  [APP_NAMESPACE]: (language: string) =>
    language === 'ar' ? import('./locales/ar/app.json') : import('./locales/en/app.json')
};
