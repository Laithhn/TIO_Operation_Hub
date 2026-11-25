import { expect, test, type Page } from '@playwright/test';

import { ACTIVE_SECTION, footer, mainNav, pageTitle, sectionRail } from './shell';
// VITIP.ONE shell (A128, replacing the VtWebGuiFramework frame of 2.34): every page renders inside the framework layout — header with
// the top navigation (one section marked), the section rail, the page title in <main>, and the footer — and opens without an error
// state. Detail pages use the first record the signed-in manager can see.

/** Calls the API from the signed-in page (same cookies as the app). */
async function getJson(page: Page, path: string): Promise<unknown> {
  return page.evaluate(async p => {
    const r = await fetch('/api/v1' + p, { headers: { Accept: 'application/json' } });
    return r.ok ? r.json() : null;
  }, path);
}
type Rec = { id: number } & Record<string, unknown>;
const firstOf = (j: unknown): Rec | undefined => (Array.isArray(j) ? j : ((j as { items?: Rec[] } | null)?.items ?? []))[0] as Rec | undefined;

const STATIC = [
  '/', '/actions', '/notifications', '/data-quality', '/reporting-center', '/reports',
  '/reporting-center/library', '/reporting-center/builder/cases', '/reporting-center/my-reports', '/reporting-center/schedules', '/reporting-center/history', '/reporting-center/templates',
  '/clients', '/clients/new', '/projects', '/contracts', '/contracts/new', '/environments', '/environments/new', '/versions', '/assets', '/firewall-rules',
  '/products', '/products/new', '/cases', '/cases/new', '/commitments', '/commitments/new', '/escalations', '/escalations/new',
  '/teams', '/handovers', '/reassignment',
  '/admin/users', '/admin/roles', '/admin/rights', '/admin/config', '/admin/config/category/contracts-cases', '/admin/config/environment-types', '/admin/policies', '/admin/jira',
  '/admin/settings', '/admin/audit', '/admin/archived'
];

async function expectFramed(page: Page, path: string, sidebarMarker = true) {
  await page.goto(path);
  await expect(page.getByRole('banner'), path).toBeVisible();
  // The notifications center is reached from the footer bell, not from a section, so no section is marked there.
  if (path !== '/notifications')
    await expect(mainNav(page).locator(':is(a, button)[class*="after:bg-[var(--top-nav-active-indicator)]"]'), `${path}: current section`).toHaveCount(1);
  await expect(footer(page), path).toContainText('TIO Operations Hub');
  if (path !== '/notifications') await expect(sectionRail(page), `${path}: section rail`).toBeVisible();
  // The current page is marked in the rail, or, for the configuration pages, in the Configuration tree at its top.
  if (sidebarMarker && path !== '/notifications')
    await expect(page.locator(':is(div:has(> div input[aria-label="Search pages"]) > nav, [role="navigation"][aria-label="Configuration"]) a[aria-current="page"]').first(), `${path}: rail marker`).toBeVisible();
  await expect(pageTitle(page), `${path}: page title`).toBeVisible();
  await expect(page.locator('[data-state="error"]'), `${path}: error state`).toHaveCount(0);
  await expect(page.getByText('Page not found'), path).toHaveCount(0);
}

test.describe('VITIP.ONE shell on every page', () => {
  test('list, form, dashboard and administration pages render in the frame', async ({ page }) => {
    test.setTimeout(240_000);
    for (const path of STATIC) await expectFramed(page, path);
  });

  test('detail pages render in the frame', async ({ page }) => {
    test.setTimeout(240_000);
    await page.goto('/');
    const paths: string[] = [];
    const add = (prefix: string, r?: Rec) => { if (r?.id) paths.push(`${prefix}/${r.id}`); };
    const client = firstOf(await getJson(page, '/clients'));
    add('/clients', client);
    if (client) {
      paths.push(`/clients/${client.id}/edit`);
      const c = await getJson(page, `/clients/${client.id}`) as { regions?: Rec[] } | null;
      add('/regions', c?.regions?.[0]);
    }
    add('/projects', firstOf(await getJson(page, '/projects')));
    add('/contracts', firstOf(await getJson(page, '/contracts')));
    const env = firstOf(await getJson(page, '/environments'));
    add('/environments', env);
    add('/assets', firstOf(await getJson(page, '/assets')));
    const product = firstOf(await getJson(page, '/products'));
    add('/products', product);
    if (product) {
      const p = await getJson(page, `/products/${product.id}`) as { microservices?: Rec[] } | null;
      add('/microservices', p?.microservices?.[0]);
    }
    add('/cases', firstOf(await getJson(page, '/cases?status=all')));
    add('/commitments', firstOf(await getJson(page, '/commitments?status=all')));
    add('/escalations', firstOf(await getJson(page, '/escalations?status=all')));
    add('/teams', firstOf(await getJson(page, '/teams')));
    add('/handovers', firstOf(await getJson(page, '/handovers?status=all')));
    expect(paths.length).toBeGreaterThanOrEqual(10);
    // Detail pages without their own sidebar entry (regions, microservices, ...) show the sidebar without an active marker.
    for (const path of paths) await expectFramed(page, path, false);
  });

  // A73/A128: the Client Map is a full-bleed, map-first page with its own title panel (the main area has no padding).
  test('the Client Map uses the full width of the frame with its own title bar', async ({ page }) => {
    await page.goto('/map');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(mainNav(page).getByRole('link', { name: 'Dashboard' })).toHaveClass(ACTIVE_SECTION);
    await expect(footer(page)).toContainText('TIO Operations Hub');
    await expect(page.getByRole('heading', { level: 1, name: 'Client Map' })).toBeVisible();
    expect(await page.getByRole('main').evaluate(m => getComputedStyle(m).paddingLeft)).toBe('0px');
    await expect(page.locator('[data-state="error"]')).toHaveCount(0);
  });

  test('the Notes workspace fills the page beside the rail', async ({ page }) => {
    await page.goto('/notes');
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(sectionRail(page).getByRole('link', { name: 'My notes' })).toBeVisible();
    await expect(page.locator('.notes')).toHaveCount(1);
    // One main landmark: the editor pane is a section of it.
    await expect(page.getByRole('main')).toHaveCount(1);
  });

  test('below 768 px the section rail gives way to the menu drawer', async ({ page }) => {
    await page.setViewportSize({ width: 700, height: 1024 });
    await page.goto('/cases');
    await expect(sectionRail(page)).toBeHidden();
    await page.getByRole('button', { name: 'Open menu' }).click();
    const drawer = page.getByRole('dialog', { name: 'Main' });
    await expect(drawer.getByRole('link', { name: 'All tickets' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
  });
});
