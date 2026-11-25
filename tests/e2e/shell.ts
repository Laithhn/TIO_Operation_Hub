import type { Locator, Page } from '@playwright/test';

// Locators for the VITIP.ONE shell (A128), which replaced the VtWebGuiFramework frame (header.hdr, #viMainToolbar, aside.side,
// footer.status). The framework markup has no test ids, so these use its landmarks and labels.

/** The page title: the first heading of <main> (the old title strip was #viMainToolbar h1). */
export const pageTitle = (page: Page): Locator => page.locator('main h1').first();

/** The top navigation in the header (one link per section; the rest under More). */
export const mainNav = (page: Page): Locator => page.getByRole('navigation', { name: 'Main' });

/**
 * The section rail on the left (the old "Section menu" sidebar): the navigation under the rail's "Search pages" box. Its
 * landmark is named after the section, so it is found by its place.
 */
export const sectionRail = (page: Page): Locator => page.locator('div:has(> div input[aria-label="Search pages"]) > nav');

/** The framework footer (the old footer.status). */
export const footer = (page: Page): Locator => page.locator('footer');

/** The footer's notifications cell; it opens the notifications pop-up (A72). Its name is "Notifications: <summary>". */
export const bellButton = (page: Page): Locator => footer(page).getByRole('button', { name: /^Notifications/ });

/** The footer's search cell; it opens the search palette (Ctrl+K or /). */
export const searchButton = (page: Page): Locator => footer(page).getByRole('button', { name: /^Search/ });

/** The footer's What's new cell; its value reads "new" until opened for the running version. */
export const whatsNewButton = (page: Page): Locator => footer(page).getByRole('button', { name: /^What's new/ });

/** The page's own More menu (the header navigation has a More button too). */
export const pageMore = (page: Page): Locator => page.getByRole('main').getByRole('button', { name: 'More', exact: true });

/** The class the framework gives the active top-navigation entry (its underline); the entry has no aria-current (KNOWN_ISSUES). */
export const ACTIVE_SECTION = /after:bg-\[var\(--top-nav-active-indicator\)\]/;

/** The sections the header offers, in order: its links, then the entries under More (the menu is closed again). */
export async function sectionNames(page: Page): Promise<string[]> {
  const nav = mainNav(page);
  await nav.waitFor();
  // Visible entries only, read in one pass: the header re-arranges its entries (and keeps measuring copies of those that do not fit)
  // after it has measured itself, so entries can be replaced while they are read. Read until two passes agree.
  const read = () => nav.evaluate(n => [...n.querySelectorAll('a, button')]
    .filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })
    .map(e => (e.textContent ?? '').trim()).filter(t => t && t !== 'More'));
  let names = await read();
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(200);
    const again = await read();
    if (JSON.stringify(again) === JSON.stringify(names)) break;
    names = again;
  }
  const more = nav.getByRole('button', { name: 'More', exact: true });
  if (await more.count()) {
    await more.click();
    await page.getByRole('menuitem').first().waitFor();
    names.push(...(await page.getByRole('menuitem').allInnerTexts()).map(s => s.trim()));
    await page.keyboard.press('Escape');
  }
  return [...new Set(names)];
}

/** The footer's quick create menu (the old header "+ New"). */
export const newButton = (page: Page): Locator => footer(page).getByRole('button', { name: /^\+ New/ });
