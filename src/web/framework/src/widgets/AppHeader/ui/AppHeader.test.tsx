import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderWithProviders } from '@/test/renderWithProviders'
import { publishBranding } from '@/entities/branding'
import { setCurrentUser } from '@/entities/user'
import { brand } from '@/shared/config'
import i18n from '@/shared/i18n'
import { AppHeader } from './AppHeader'

// AppHeader's `nav` slot is injected by AppLayout (widgets/TopNavMenu) rather than imported
// directly here - a widget can't cross-import a sibling widget under FSD's layer-direction rule,
// same as `breadcrumbs` used to work before it moved out of the header entirely. A plain stand-in
// node is enough to test the slot mechanics; TopNavMenu's own behavior is covered by its own test.
function renderHeader(overrides?: Partial<Parameters<typeof AppHeader>[0]>) {
  const onMenuButtonClick = vi.fn()
  const result = renderWithProviders(
    <AppHeader
      onMenuButtonClick={onMenuButtonClick}
      nav={<span data-testid="nav-slot" />}
      {...overrides}
    />,
  )
  return { ...result, onMenuButtonClick }
}

describe('AppHeader', () => {
  it('renders the brand wordmark and the injected nav slot, with no search box', () => {
    renderHeader()

    expect(screen.getByText(brand.wordmark.name)).toBeInTheDocument()
    expect(screen.getByTestId('nav-slot')).toBeInTheDocument()
    // the header search box was dropped from the finalized design
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
  })

  it('fires the hamburger callback', async () => {
    const user = userEvent.setup()
    const { onMenuButtonClick } = renderHeader()

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(onMenuButtonClick).toHaveBeenCalledTimes(1)
  })

  it('opens the notifications popover', async () => {
    const user = userEvent.setup()
    renderHeader()

    await user.click(screen.getByRole('button', { name: 'Notifications' }))

    expect(await screen.findByText('No notifications')).toBeInTheDocument()
  })

  it('shows no account menu while logged out', () => {
    renderHeader()
    expect(screen.queryByRole('button', { name: 'Account menu' })).not.toBeInTheDocument()
  })

  it('shows the user avatar initials and logs out from the account menu', async () => {
    const user = userEvent.setup()
    const { store } = renderHeader()
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Test User', email: 'test@example.com' }))

    const trigger = await screen.findByRole('button', { name: 'Account menu' })
    expect(trigger).toHaveTextContent('TU')
    await user.click(trigger)
    expect(await screen.findByText('Test User')).toBeInTheDocument()
    await user.click(await screen.findByRole('menuitem', { name: /log out/i }))

    await waitFor(() => expect(store.getState().user.status).toBe('unauthenticated'))
  })

  it('switches the theme from the account menu, and the menu stays open', async () => {
    const user = userEvent.setup()
    const { store } = renderHeader()
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Test User', email: 'test@example.com' }))

    await user.click(await screen.findByRole('button', { name: 'Account menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Light mode' }))
    expect(store.getState().theme.mode).toBe('light')
    await user.click(screen.getByRole('menuitem', { name: 'Dark mode' }))
    expect(store.getState().theme.mode).toBe('dark')
  })

  it('switches the language from the account menu', async () => {
    const user = userEvent.setup()
    const { store } = renderHeader()
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Test User', email: 'test@example.com' }))

    await user.click(await screen.findByRole('button', { name: 'Account menu' }))
    // Radix opens a submenu from the keyboard the same way it does for a pointer: ArrowRight on
    // its trigger (jsdom has no layout for the pointer path), then Enter on the item.
    screen.getByRole('menuitem', { name: 'Language' }).focus()
    await user.keyboard('{ArrowRight}')
    const arabic = await screen.findByRole('menuitemradio', { name: 'العربية' })
    arabic.focus()
    await user.keyboard('{Enter}')
    await waitFor(() => expect(i18n.language).toBe('ar'))
    await i18n.changeLanguage('en')
  })

  it('no longer shows a separate theme button or language select in the header', () => {
    renderHeader()
    expect(screen.queryByRole('button', { name: 'Toggle theme' })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: 'Switch language' })).not.toBeInTheDocument()
  })

  it('shows a search button in place of the old fullscreen toggle', async () => {
    const user = userEvent.setup()
    renderHeader()

    expect(screen.queryByRole('button', { name: 'Enter full screen' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('Search is not available yet')).toBeInTheDocument()
  })

  it("shows the organisation's name and the user's name, without a theme switch when locked", async () => {
    const user = userEvent.setup()
    const { store } = renderHeader()
    store.dispatch(
      publishBranding({
        version: 1,
        name: 'Tahakom',
        centreLogo: null,
        favicon: null,
        footerText: '© Tahakom',
        poweredBy: false,
        showUserName: true,
        vars: { light: {}, dark: {} },
        defaultTheme: 'light',
        canChangeTheme: false,
      }),
    )
    store.dispatch(setCurrentUser({ id: '1', displayName: 'Test User', email: 'test@example.com' }))

    expect(await screen.findByText('Tahakom')).toBeInTheDocument()
    const trigger = screen.getByRole('button', { name: 'Account menu' })
    expect(trigger).toHaveTextContent('Test User')
    await user.click(trigger)
    expect(screen.queryByRole('menuitem', { name: /mode/ })).not.toBeInTheDocument()
  })
})
