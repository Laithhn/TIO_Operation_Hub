import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { createTestStore, renderWithProviders } from '@/test/renderWithProviders'
import { publishBranding } from '@/entities/branding'
import { setCurrentUser } from '@/entities/user'
import { brand } from '@/shared/config'
import { AppFooter } from './AppFooter'

describe('AppFooter', () => {
  it('renders the company/product brand and the version', () => {
    renderWithProviders(<AppFooter />)

    expect(screen.getByText(brand.companyName)).toBeInTheDocument()
    expect(screen.getByText(brand.productName)).toBeInTheDocument()
    expect(screen.getByText(__APP_VERSION__)).toBeInTheDocument()
  })

  it('does not show the signed-in user (the header avatar does)', () => {
    const store = createTestStore()
    store.dispatch(
      setCurrentUser({ id: '1', displayName: 'Ada Lovelace', email: 'ada@example.com' }),
    )
    renderWithProviders(<AppFooter />, { store })

    expect(screen.queryByText(/Ada Lovelace/)).not.toBeInTheDocument()
  })
})

describe('AppFooter with a published brand', () => {
  it("shows the organisation's footer text, powered by the product", () => {
    const store = createTestStore()
    store.dispatch(
      publishBranding({
        version: 1,
        name: 'Tahakom',
        centreLogo: null,
        favicon: null,
        footerText: '© Tahakom',
        poweredBy: true,
        showUserName: false,
        vars: { light: {}, dark: {} },
        defaultTheme: 'dark',
        canChangeTheme: true,
      }),
    )
    renderWithProviders(<AppFooter />, { store })

    expect(screen.getByText(`© Tahakom · Powered by ${brand.wordmark.name}`)).toBeInTheDocument()
    expect(screen.queryByText(brand.companyName)).not.toBeInTheDocument()
  })
})
