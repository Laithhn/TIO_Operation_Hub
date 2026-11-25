import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import resourcesToBackend from 'i18next-resources-to-backend'
import { reportError } from '@/shared/lib'
import { languages, getLanguage } from './languages'

/**
 * The framework's own namespace - every key shipped in this directory's `locales/<lng>/common.json`
 * (auth, header, footer, ui-components showcase, ...). It is also i18next's `defaultNS`, so a bare
 * `t('key', 'Default')` resolves here first.
 */
export const FRAMEWORK_NAMESPACE = 'common'

/**
 * Lazily loads one namespace's JSON for one language - the function shape a `resourcesToBackend`
 * loader takes, minus the namespace argument (each loader is registered under its own namespace
 * name in `initI18n`'s `loaders` map). It must be a dynamic `import()` written *inside* the package
 * that owns the JSON: Vite resolves the glob at build time relative to the file the `import()` is
 * in, so the framework can't reach into an application's locale directory on its behalf.
 */
export type NamespaceLoader = (language: string) => Promise<{ default: Record<string, unknown> }>

export interface InitI18nOptions {
  /**
   * Application-owned namespaces, keyed by namespace name. Every registered namespace is also a
   * `fallbackNS`, so framework code that translates a *runtime* key with no namespace prefix -
   * `t(node.labelKey)` on a server-driven menu node whose `nav.*` keys the application owns -
   * still resolves without the framework knowing which namespace the application put it in.
   */
  loaders?: Record<string, NamespaceLoader>
}

function applyDocumentDirection(languageCode: string) {
  const language = getLanguage(languageCode) ?? languages[0]
  document.documentElement.lang = language.code
  document.documentElement.dir = language.isRtl ? 'rtl' : 'ltr'
}

let initialization: Promise<void> | undefined

/**
 * Initializes the shared i18next instance exactly once (later calls return the same promise), with
 * the framework's `common` namespace plus whatever application namespaces are passed in. The
 * application calls this from its entry point (and its test setup) - the framework never
 * self-initializes at module load, because only the application knows which namespaces exist.
 * The returned promise never rejects: an init failure is reported through `reportError` and the app
 * keeps rendering `t()`'s default strings (the i18n hard rule guarantees every call has one).
 */
export function initI18n({ loaders = {} }: InitI18nOptions = {}): Promise<void> {
  if (initialization) return initialization

  const applicationNamespaces = Object.keys(loaders)

  initialization = i18n
    // lazy-loads locales/<lng>/<ns>.json via dynamic import - adding a language never grows the main bundle
    .use(
      resourcesToBackend((language: string, namespace: string) => {
        const loader = loaders[namespace]
        return loader ? loader(language) : import(`./locales/${language}/${namespace}.json`)
      }),
    )
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      fallbackLng: 'en',
      supportedLngs: languages.map((language) => language.code),
      ns: [FRAMEWORK_NAMESPACE, ...applicationNamespaces],
      defaultNS: FRAMEWORK_NAMESPACE,
      fallbackNS: applicationNamespaces.length > 0 ? applicationNamespaces : false,
      interpolation: { escapeValue: false },
      detection: { order: ['localStorage', 'navigator'], caches: ['localStorage'] },
      // Every t() call in this app passes a default string, so there's no flash
      // of untranslated content risk here - and disabling Suspense avoids a real
      // race: without it, any component rendering before the lazy-loaded locale
      // chunk resolves (and it's not wrapped in a <Suspense> boundary) renders
      // blank instead of showing the default text.
      react: { useSuspense: false },
    })
    .then(() => applyDocumentDirection(i18n.language))
    .catch((error: unknown) => reportError(error, { context: 'i18n.init' }))

  i18n.on('languageChanged', applyDocumentDirection)

  return initialization
}

export default i18n
