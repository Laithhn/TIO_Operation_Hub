import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { BRANDING_STORAGE_KEY, usePersistedWrite } from '@/shared/lib'
import type { BrandingState, PublishedBranding } from '../model/brandingSlice'

/** Typed against the minimal slice shape, so the entity doesn't depend on app/model. */
type StateWithBranding = { branding: BrandingState }

/**
 * The brand the shell shows: a draft being previewed in this browser, else the organisation's
 * published brand, or null for the product's own look.
 */
export function useBranding(): PublishedBranding | null {
  return useSelector(
    (state: StateWithBranding) => state.branding.preview ?? state.branding.published,
  )
}

/** Whether a draft brand is being previewed in this browser. */
export function useBrandPreview(): boolean {
  return useSelector((state: StateWithBranding) => state.branding.preview !== null)
}

/** The published brand only - what is stored and what may lock the theme; never a preview. */
export function usePublishedBranding(): PublishedBranding | null {
  return useSelector((state: StateWithBranding) => state.branding.published)
}

/** The id of the `<style>` element that carries the brand's theme overrides. */
const STYLE_ID = 'vitip-branding'

/** `:root { --a: 1; }` for one theme's overrides; `''` when there are none. */
function rules(selector: string, vars: Readonly<Record<string, string>>): string {
  const body = Object.entries(vars)
    .filter(([name, value]) => /^--[\w-]+$/.test(name) && !/[;{}<>]/.test(value))
    .map(([name, value]) => `${name}: ${value};`)
    .join(' ')
  return body ? `${selector} { ${body} }` : ''
}

/** The theme overrides as one stylesheet; light ones under `:root`, dark ones under data-theme. */
export function brandingStylesheet(brand: PublishedBranding): string {
  return [rules(':root', brand.vars.light), rules(":root[data-theme='dark']", brand.vars.dark)]
    .filter(Boolean)
    .join('\n')
}

/**
 * Applies the brand to the whole app: its theme overrides as one `<style>` element in `<head>`
 * (removed again for the product look), and its favicon. Keeps the published brand - never a
 * preview - in storage, so a reload starts branded. Mounted once, next to the theme effect.
 */
export function useBrandingEffect() {
  const brand = useBranding()
  const published = usePublishedBranding()
  usePersistedWrite(BRANDING_STORAGE_KEY, published ? JSON.stringify(published) : '')

  useEffect(() => {
    const existing = document.getElementById(STYLE_ID)
    if (!brand) {
      existing?.remove()
      return
    }
    const style = existing ?? document.createElement('style')
    style.id = STYLE_ID
    style.textContent = brandingStylesheet(brand)
    if (!existing) document.head.appendChild(style)
  }, [brand])

  const favicon = brand?.favicon ?? null
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>("link[rel~='icon']")
    if (!link) return
    const original = link.dataset.productHref ?? link.href
    link.dataset.productHref = original
    link.href = favicon ?? original
  }, [favicon])
}
