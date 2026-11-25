export interface Language {
  code: string
  label: string
  isRtl: boolean
}

/**
 * Add a language by adding one entry here plus its
 * `locales/<code>/common.json` file - no other code changes needed.
 */
export const languages: Language[] = [
  { code: 'en', label: 'English', isRtl: false },
  { code: 'ar', label: 'العربية', isRtl: true },
]

export function getLanguage(code: string): Language | undefined {
  return languages.find((language) => language.code === code)
}
