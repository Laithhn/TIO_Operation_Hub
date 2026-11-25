import { useTranslation } from 'react-i18next'
import type { ComboboxLabels } from './Combobox'

/** Shared translated defaults for `Combobox`, so every filter dropdown across the app doesn't
 * retype the same four strings. */
export function useComboboxLabels(): ComboboxLabels {
  const { t } = useTranslation()

  return {
    placeholder: t('common.combobox.placeholder', 'Select an option...'),
    searchPlaceholder: t('common.combobox.searchPlaceholder', 'Search...'),
    noResults: t('common.combobox.noResults', 'No results.'),
    clear: t('common.combobox.clear', 'Clear selection'),
  }
}
