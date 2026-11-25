import { test, expect } from '@playwright/test'

// Shell/chrome behaviour, owned by the framework: responsive top nav vs. drawer, the floating nav
// fallback, theme and language toggles. The welcome page is a chromed page, so everything is
// exercised there. (Moved from one-web's responsive-nav / theme-and-language specs when the
// framework got its own host - an application's e2e suite covers its own journeys only.)

test.describe('top nav and drawer', () => {
  test('desktop viewport shows the horizontal top nav with no menu button', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
    await expect(page.getByRole('button', { name: /open menu/i })).not.toBeVisible()
  })

  test('mobile viewport hides the top nav behind a menu button that opens/closes a drawer', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/')

    await expect(page.getByRole('navigation', { name: 'Main' })).not.toBeVisible()

    const menuButton = page.getByRole('button', { name: /open menu/i })
    await expect(menuButton).toBeVisible()
    await menuButton.click()

    const drawer = page.getByRole('dialog', { name: 'Main' })
    await expect(drawer).toBeVisible()
    await expect(drawer.getByRole('link', { name: 'UI Components' })).toBeVisible()

    await page.getByRole('button', { name: /close/i }).click()
    await expect(drawer).not.toBeVisible()
  })

  test('the floating menu takes over in focus mode', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    // No floating menu while the top nav is on screen...
    await expect(page.getByRole('navigation', { name: 'Floating' })).not.toBeVisible()

    // ...but focus mode collapses the header and summons it as the navigation fallback. The host
    // menu is domain-shaped, so its first level is the domains and the pages sit under each.
    await page.getByRole('button', { name: 'Enter full screen' }).click()
    const floatingNav = page.getByRole('navigation', { name: 'Floating' })
    await floatingNav.getByRole('button', { name: /toggle navigation/i }).click()
    await floatingNav.getByRole('button', { name: 'Dashboard' }).click()
    await floatingNav.getByRole('button', { name: 'UI Components' }).click()
    await expect(page).toHaveURL(/\/ui-components$/)
  })

  test('the centre logo opens the domain picker and a pick keeps its pages in the header', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    const topNav = page.getByRole('navigation', { name: 'Main' })
    await topNav.getByRole('button', { name: 'Choose domain' }).click()
    const picker = page.getByRole('dialog', { name: 'Choose a domain' })
    await expect(picker).toBeVisible()
    await expect(picker.getByRole('button', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'true',
    )

    await picker.getByRole('button', { name: 'Monitoring' }).click()
    await expect(picker).not.toBeVisible()
    await expect(topNav.getByRole('link', { name: 'UI Components' })).toBeVisible()
  })

  test('the logo drags the nav cluster out of the header, and back in', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/')

    const topNav = page.getByRole('navigation', { name: 'Main' })
    const logo = topNav.getByRole('button', { name: 'Choose domain' })
    const box = await logo.boundingBox()
    if (!box) throw new Error('logo has no box')

    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(640, 300, { steps: 8 })
    await page.mouse.move(640, 420, { steps: 8 })
    await page.mouse.up()

    const bar = page.getByTestId('top-nav-floating-bar')
    await expect(bar).toBeVisible()
    await expect(bar.getByRole('link', { name: 'UI Components' })).toBeVisible()
    // the click that ends the drag must not also open the domain picker
    await expect(page.getByRole('dialog', { name: 'Choose a domain' })).not.toBeVisible()

    // collapse the page names to just the logo, then show them again
    await page.getByRole('button', { name: 'Hide page names' }).click()
    await expect(bar).not.toBeVisible()
    await page.getByRole('button', { name: 'Show page names' }).click()
    await expect(bar).toBeVisible()

    // drag it back over the header by its logo
    const floatingBox = await page.getByTestId('top-nav-logo').boundingBox()
    if (!floatingBox) throw new Error('floating logo has no box')
    await page.mouse.move(
      floatingBox.x + floatingBox.width / 2,
      floatingBox.y + floatingBox.height / 2,
    )
    await page.mouse.down()
    await page.mouse.move(400, 200, { steps: 8 })
    await page.mouse.move(400, 15, { steps: 8 })
    await page.mouse.up()

    await expect(bar).not.toBeVisible()
    await expect(topNav.getByRole('link', { name: 'UI Components' })).toBeVisible()
  })
})

test.describe('theme and language', () => {
  test('defaults to dark mode and toggles to light', async ({ page }) => {
    await page.goto('/')

    const html = page.locator('html')
    await expect(html).toHaveAttribute('data-theme', 'dark')

    await page.getByRole('button', { name: /account menu/i }).click()
    await page.getByRole('menuitem', { name: /light mode/i }).click()
    await expect(html).toHaveAttribute('data-theme', 'light')
  })

  test('switching language flips document direction to RTL', async ({ page }) => {
    await page.goto('/')

    const html = page.locator('html')
    await expect(html).toHaveAttribute('dir', 'ltr')

    await page.getByRole('button', { name: /account menu/i }).click()
    await page.getByRole('menuitem', { name: /language/i }).click()
    await page.getByRole('menuitemradio', { name: 'العربية' }).click()

    await expect(html).toHaveAttribute('dir', 'rtl')
    await expect(html).toHaveAttribute('lang', 'ar')
  })
})
