import { describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import {
  brandingReducer,
  previewBranding,
  publishBranding,
  type PublishedBranding,
} from '../model/brandingSlice'
import { BrandPreviewBanner } from './BrandPreviewBanner'

const BRAND: PublishedBranding = {
  version: 3,
  name: 'Tahakom',
  centreLogo: null,
  favicon: null,
  footerText: null,
  poweredBy: false,
  showUserName: false,
  vars: { light: {}, dark: {} },
  defaultTheme: 'light',
  canChangeTheme: true,
}

function renderBanner() {
  const store = configureStore({ reducer: { branding: brandingReducer } })
  render(
    <Provider store={store}>
      <BrandPreviewBanner />
    </Provider>,
  )
  return store
}

describe('BrandPreviewBanner', () => {
  it('shows only while previewing, saying who sees what, and ends the preview', async () => {
    const user = userEvent.setup()
    const store = renderBanner()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()

    act(() => {
      store.dispatch(previewBranding(BRAND))
    })
    expect(screen.getByRole('status')).toHaveTextContent('Previewing your draft on this page')
    expect(screen.getByRole('status')).toHaveTextContent(
      'Everyone else still sees the product look.',
    )

    act(() => {
      store.dispatch(publishBranding(BRAND))
    })
    expect(screen.getByRole('status')).toHaveTextContent('Everyone else still sees Version 3.')

    await user.click(screen.getByRole('button', { name: 'Exit preview' }))
    expect(store.getState().branding.preview).toBeNull()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
