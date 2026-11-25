import { test, expect } from '@playwright/test'

// The standalone host must never talk to an API or an identity provider - only applications do.
// Every test records the page's outgoing requests and asserts none left the host's own origin.
// (Module state is per worker process, and a file's tests run sequentially within a worker.)
let externalRequests: string[] = []

test.beforeEach(({ page }) => {
  externalRequests = []
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== 'http://127.0.0.1:4174') {
      externalRequests.push(request.url())
    }
  })
})

test.afterEach(() => {
  expect(externalRequests, 'the host made requests outside its own origin').toEqual([])
})

test('opens on the welcome page, signed in with the static session, with the two-link main nav', async ({
  page,
}) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: /vitip web framework/i })).toBeVisible()
  // The static session's user is rendered by the shell (footer "User: ..." line).
  await expect(page.getByText(/framework host/i).first()).toBeVisible()

  const nav = page.getByRole('navigation', { name: 'Main' })
  await expect(nav).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Home' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'UI Components' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Command Center' })).toBeVisible()
  await expect(nav.getByRole('link')).toHaveCount(3)
})

test('navigates to the UI Components showcase from the top nav and back home', async ({ page }) => {
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Main' })

  await nav.getByRole('link', { name: 'UI Components' }).click()
  await expect(page).toHaveURL(/\/ui-components$/)
  await expect(page.getByRole('heading', { name: /ui components/i })).toBeVisible()

  await nav.getByRole('link', { name: 'Home' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: /vitip web framework/i })).toBeVisible()
})

test('a deep link into the showcase renders directly - no login round-trip', async ({ page }) => {
  await page.goto('/ui-components')
  await expect(page).toHaveURL(/\/ui-components$/)
  await expect(page.getByRole('heading', { name: /ui components/i })).toBeVisible()
})

test('/login sends the always-signed-in host straight back home', async ({ page }) => {
  await page.goto('/login')
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: /vitip web framework/i })).toBeVisible()
})
