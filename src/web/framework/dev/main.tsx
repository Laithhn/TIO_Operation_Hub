import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { brand } from '@/shared/config'
import { initI18n } from '@/shared/i18n'
import { installGlobalErrorReporting } from '@/shared/lib'
import { HostApp } from './App'
import '@/app/styles/global.css'

// The framework's standalone host (`pnpm --filter @vitip/web-framework dev`): the shell around
// the framework's own pages, with a hardcoded menu and no API - see session.ts and README.md.
installGlobalErrorReporting()

void initI18n({
  loaders: {
    // The host's own namespace: the two menu labels. Same mechanism an application uses.
    host: (language) => import(`./locales/${language}/host.json`),
  },
})

document.title = brand.productName

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HostApp />
  </StrictMode>,
)
