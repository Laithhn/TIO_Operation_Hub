import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import i18n from '@/shared/i18n'
import { renderWithProviders } from '@/test/renderWithProviders'
import { LanguageSwitch } from './LanguageSwitch'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('LanguageSwitch', () => {
  it('changes the active language when a menu item is chosen', async () => {
    const user = userEvent.setup()
    const changeLanguage = vi.spyOn(i18n, 'changeLanguage').mockResolvedValue(i18n.t)

    renderWithProviders(<LanguageSwitch />)

    await user.click(screen.getByRole('combobox'))
    await user.click(await screen.findByRole('option', { name: 'العربية' }))

    expect(changeLanguage).toHaveBeenCalledWith('ar')
  })
})
