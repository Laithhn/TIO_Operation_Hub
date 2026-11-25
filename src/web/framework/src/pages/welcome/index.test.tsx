import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderWithProviders } from '@/test/renderWithProviders'
import WelcomePage from './index'

describe('WelcomePage', () => {
  it('renders the framework title, its version and the showcase link', () => {
    renderWithProviders(<WelcomePage />)

    expect(screen.getByRole('heading', { name: /vitip web framework/i })).toBeInTheDocument()
    expect(screen.getByText(`v${__APP_VERSION__}`)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ui components showcase/i })).toHaveAttribute(
      'href',
      '/ui-components',
    )
  })

  it('lists the package contents and the host contract', () => {
    renderWithProviders(<WelcomePage />)

    expect(screen.getByText(/theme tokens/i)).toBeInTheDocument()
    expect(screen.getByText(/createFrameworkStore \/ createFrameworkRouter/i)).toBeInTheDocument()
    expect(screen.getByText(/initI18n\(\{ loaders \}\)/i)).toBeInTheDocument()
  })
})
