import { useTranslation } from 'react-i18next'
import { Languages } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/shared/ui'
import { languages } from '@/shared/i18n'

export function LanguageSwitch() {
  const { i18n, t } = useTranslation()

  return (
    <Select value={i18n.language} onValueChange={(code) => void i18n.changeLanguage(code)}>
      <SelectTrigger
        aria-label={t('language.switch', 'Switch language')}
        size="sm"
        className="w-36"
      >
        <Languages className="size-4" />
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {languages.map((language) => (
          <SelectItem key={language.code} value={language.code}>
            {language.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
