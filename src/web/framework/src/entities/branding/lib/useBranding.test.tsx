import { describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import {
  brandingReducer,
  clearBranding,
  previewBranding,
  publishBranding,
  type PublishedBranding,
} from '../model/brandingSlice'
import { BrandMark } from '../ui/BrandMark'
import { brandingStylesheet, useBrandingEffect } from './useBranding'

const BRAND: PublishedBranding = {
  version: 1,
  name: 'Tahakom',
  centreLogo: 'data:image/png;base64,AAAA',
  favicon: null,
  footerText: null,
  poweredBy: false,
  showUserName: false,
  vars: {
    light: { '--header-bg': '#6A083D', '--primary': '#6A083D' },
    dark: { '--background': '#1B1416' },
  },
  defaultTheme: 'dark',
  canChangeTheme: true,
}

function Effect() {
  useBrandingEffect()
  return null
}

describe('branding', () => {
  it('writes light overrides under :root and dark ones under data-theme', () => {
    expect(brandingStylesheet(BRAND)).toBe(
      ":root { --header-bg: #6A083D; --primary: #6A083D; }\n:root[data-theme='dark'] { --background: #1B1416; }",
    )
  })

  it('drops anything that is not a plain custom property and value', () => {
    const sheet = brandingStylesheet({
      ...BRAND,
      vars: {
        light: { '--ok': 'red', '--bad': 'red; } body { display: none', '--x y': 'red' },
        dark: {},
      },
    })
    expect(sheet).toBe(':root { --ok: red; }')
  })

  it('applies a published brand as one stylesheet and removes it for the product look', () => {
    const store = configureStore({ reducer: { branding: brandingReducer } })
    render(
      <Provider store={store}>
        <Effect />
        <BrandMark className="size-8" />
      </Provider>,
    )
    expect(document.getElementById('vitip-branding')).toBeNull()

    act(() => {
      store.dispatch(publishBranding(BRAND))
    })
    expect(document.getElementById('vitip-branding')?.textContent).toContain('--header-bg: #6A083D')
    // the centre logo replaces the product mark
    expect(screen.getByRole('presentation')).toHaveAttribute('src', BRAND.centreLogo)

    act(() => {
      store.dispatch(clearBranding())
    })
    expect(document.getElementById('vitip-branding')).toBeNull()
  })

  it("swaps the browser-tab icon for the brand's favicon and puts the product's back", () => {
    const store = configureStore({ reducer: { branding: brandingReducer } })
    const link = document.createElement('link')
    link.rel = 'icon'
    link.href = 'http://localhost/favicon.svg'
    document.head.appendChild(link)
    render(
      <Provider store={store}>
        <Effect />
        <BrandMark />
      </Provider>,
    )

    const favicon = 'data:image/png;base64,AA=='
    act(() => {
      store.dispatch(publishBranding({ ...BRAND, favicon }))
    })
    expect(link.href).toBe(favicon)
    expect(screen.getByRole('presentation')).toHaveAttribute('class', 'object-contain ')

    act(() => {
      store.dispatch(clearBranding())
    })
    expect(link.href).toBe('http://localhost/favicon.svg')
    link.remove()
  })

  it('shows a previewed draft in the shell, and the published brand again when it ends', () => {
    const store = configureStore({ reducer: { branding: brandingReducer } })
    render(
      <Provider store={store}>
        <Effect />
      </Provider>,
    )
    act(() => {
      store.dispatch(publishBranding(BRAND))
      store.dispatch(
        previewBranding({ ...BRAND, vars: { light: { '--header-bg': '#22272E' }, dark: {} } }),
      )
    })
    expect(document.getElementById('vitip-branding')?.textContent).toBe(
      ':root { --header-bg: #22272E; }',
    )
    // The preview is never what's published.
    expect(store.getState().branding.published).toEqual(BRAND)

    act(() => {
      store.dispatch(previewBranding(null))
    })
    expect(document.getElementById('vitip-branding')?.textContent).toContain('#6A083D')
    act(() => {
      store.dispatch(clearBranding())
    })
  })
})
