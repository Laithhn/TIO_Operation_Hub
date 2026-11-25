import { useTranslation } from 'react-i18next'
import type { DataTableLabels } from './Table'

/**
 * Every business page that renders a `DataTable` needs the exact same translated
 * `labels` object - built once here instead of re-typed at every call site.
 */
export function useDataTableLabels(): DataTableLabels {
  const { t } = useTranslation()

  return {
    rowsPerPage: t('common.table.rowsPerPage', 'Rows per page'),
    previousPage: t('common.table.previousPage', 'Previous page'),
    nextPage: t('common.table.nextPage', 'Next page'),
    noResults: t('common.table.noResults', 'No results.'),
    filterPlaceholder: t('common.table.filterPlaceholder', 'Filter…'),
    clearFilter: t('common.table.clearFilter', 'All'),
    export: t('common.table.export', 'Export'),
    pageInfo: (page, pageCount) =>
      t('common.table.pageInfo', 'Page {{page}} of {{pageCount}}', { page, pageCount }),
    showingInfo: (start, end, total) =>
      t('common.table.showingInfo', 'Showing {{start}}-{{end}} of {{total}}', {
        start,
        end,
        total,
      }),
  }
}
