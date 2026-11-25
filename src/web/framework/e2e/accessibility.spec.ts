import { test, expect } from '@playwright/test'
import { expectNoSeriousViolations } from '../e2e-utils.ts'

// axe scans of the framework's own pages inside its shell. Timing waits below are for
// transitions axe would otherwise catch mid-interpolation - each one is documented in CLAUDE.md's
// Accessibility section.

test('welcome page has no serious a11y violations (dark mode, the default)', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expectNoSeriousViolations(page)
})

test('welcome page has no serious a11y violations (light mode)', async ({ page }) => {
  await page.goto('/')
  // Theme and language live in the avatar's account menu.
  await page.getByRole('button', { name: /account menu/i }).click()
  await page.getByRole('menuitem', { name: /light mode/i }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  // The menu stays open after a theme switch - close it and let its portal unmount first.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).not.toBeAttached()
  // Buttons use `transition-colors` (~150ms) - wait out the interpolation before scanning.
  await page.waitForTimeout(300)
  await expectNoSeriousViolations(page)
})

test('welcome page has no serious a11y violations (Arabic/RTL)', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /account menu/i }).click()
  await page.getByRole('menuitem', { name: /language/i }).click()
  await page.getByRole('menuitemradio', { name: 'العربية' }).click()
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  // Radix's menu portal stays mounted during its exit animation with aria-hidden on siblings.
  await expect(page.getByRole('menu')).not.toBeAttached()
  await expectNoSeriousViolations(page)
})

test('mobile drawer open has no serious a11y violations', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: /open menu/i }).click()
  await expect(page.getByRole('dialog', { name: 'Main' })).toBeVisible()
  await page.waitForTimeout(300)
  await expectNoSeriousViolations(page)
})

test('floating menu open has no serious a11y violations', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Enter full screen' }).click()
  const floatingNav = page.getByRole('navigation', { name: 'Floating' })
  await floatingNav.getByRole('button', { name: /toggle navigation/i }).click()
  await expect(floatingNav.getByRole('button', { name: 'Dashboard' })).toBeVisible()
  // The menu buttons animate in with staggered 250ms transitions.
  await page.waitForTimeout(600)
  await expectNoSeriousViolations(page)
})

test('domain picker open has no serious a11y violations', async ({ page }) => {
  await page.goto('/')
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('button', { name: 'Choose domain' })
    .click()
  await expect(page.getByRole('dialog', { name: 'Choose a domain' })).toBeVisible()
  // The ring zooms/fades in over ~200ms.
  await page.waitForTimeout(400)
  await expectNoSeriousViolations(page)
})

test('ui components page has no serious a11y violations', async ({ page }) => {
  await page.goto('/ui-components')
  await expect(page.getByRole('heading', { name: /ui components/i })).toBeVisible()
  await expectNoSeriousViolations(page)
})

test('ui components page has no serious a11y violations with the brand pulse rail open', async ({
  page,
}) => {
  await page.goto('/ui-components')
  await expect(page.getByRole('heading', { name: /ui components/i })).toBeVisible()

  await page.getByRole('button', { name: /open quick actions/i }).click()
  // Items roll out with a 60ms-per-index stagger plus a 700ms one-shot camera flash.
  await page.waitForTimeout(1200)
  await expectNoSeriousViolations(page)
})
