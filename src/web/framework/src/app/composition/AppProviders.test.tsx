import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import { publishBranding } from '@/entities/branding'
import i18n from '@/shared/i18n'
import { createTestStore } from '@/test/renderWithProviders'
import { AppProviders } from './AppProviders'

// AppProviders wires DirectionProvider's `dir` from the active language (see the component's own
// doc comment on why Radix needs this explicitly) - stub the library to observe what `dir` it was
// given, rather than asserting on Radix's own internal DOM output.
vi.mock('@radix-ui/react-direction', () => ({
  DirectionProvider: ({ dir, children }: { dir: string; children: React.ReactNode }) => (
    <div data-testid="direction-provider" data-dir={dir}>
      {children}
    </div>
  ),
}))

afterEach(async () => {
  delete document.documentElement.dataset.theme
  await i18n.changeLanguage('en')
})

describe('AppProviders', () => {
  it('renders children and defaults to ltr for English', async () => {
    render(
      <AppProviders store={createTestStore()}>
        <div data-testid="child">content</div>
      </AppProviders>,
    )

    expect(await screen.findByTestId('child')).toBeInTheDocument()
    expect(screen.getByTestId('direction-provider')).toHaveAttribute('data-dir', 'ltr')
  })

  it('switches to rtl for Arabic', async () => {
    await i18n.changeLanguage('ar')

    render(
      <AppProviders store={createTestStore()}>
        <div data-testid="child">content</div>
      </AppProviders>,
    )

    await waitFor(() =>
      expect(screen.getByTestId('direction-provider')).toHaveAttribute('data-dir', 'rtl'),
    )
  })

  it('seeds a static session instead of running the auth bootstrap when one is given', async () => {
    const store = createTestStore()

    render(
      <AppProviders
        store={store}
        staticSession={{
          user: { id: 'static', displayName: 'Static User', email: 'static@example.com' },
          permissions: [],
          menu: [],
        }}
      >
        <div data-testid="child">content</div>
      </AppProviders>,
    )

    expect(await screen.findByTestId('child')).toBeInTheDocument()
    await waitFor(() => expect(store.getState().user.status).toBe('authenticated'))
    expect(store.getState().user.currentUser?.id).toBe('static')
  })

  it('falls back to the first language (ltr) for an unrecognized language code', async () => {
    await i18n.changeLanguage('de')

    render(
      <AppProviders store={createTestStore()}>
        <div data-testid="child">content</div>
      </AppProviders>,
    )

    await waitFor(() =>
      expect(screen.getByTestId('direction-provider')).toHaveAttribute('data-dir', 'ltr'),
    )
  })

  it("keeps the app on a published brand's theme when the brand locks it", async () => {
    const store = createTestStore()
    store.dispatch(
      publishBranding({
        version: 1,
        name: 'Tahakom',
        centreLogo: null,
        favicon: null,
        footerText: '© Tahakom',
        poweredBy: false,
        showUserName: false,
        vars: { light: {}, dark: {} },
        defaultTheme: 'light',
        canChangeTheme: false,
      }),
    )
    render(
      <AppProviders store={store}>
        <div data-testid="child">content</div>
      </AppProviders>,
    )

    await waitFor(() => expect(store.getState().theme.mode).toBe('light'))
    expect(document.getElementById('vitip-branding')).toBeInTheDocument()
  })
})
