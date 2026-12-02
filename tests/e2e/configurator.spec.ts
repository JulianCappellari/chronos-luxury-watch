import { expect, test, type Page } from '@playwright/test';
import { watchErrors } from './helpers';

const CASES = ['obsidian', 'titanium', 'champagne'] as const;
const STRAPS = ['carbon', 'umber'] as const;
const VIEWS = ['front', 'back'] as const;

const shownImg = (page: Page) => page.locator('.viewer__img:not(.viewer__img--prev)');
/** Scroll the control below the sticky (mobile) viewer, like a user would, then select it. */
async function reveal(page: Page, sel: string) {
  await page.evaluate((q) => {
    const r = document.querySelector(q)!.getBoundingClientRect();
    window.scrollBy(0, r.top - window.innerHeight * 0.78);
  }, sel);
  await page.waitForTimeout(80);
}
async function pick(page: Page, name: string, value: string) {
  const sel = `input[name="${name}"][value="${value}"]`;
  await reveal(page, sel);
  await page.locator(sel).check({ force: true });
}

test('all 12 combinations show the matching image, alt, summary and URL', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/#make-time-yours');
  await page.locator('#make-time-yours').scrollIntoViewIfNeeded();
  for (const c of CASES) for (const s of STRAPS) for (const v of VIEWS) {
    await pick(page, 'case', c);
    await pick(page, 'strap', s);
    await pick(page, 'view', v);
    await expect(shownImg(page)).toHaveAttribute('src', new RegExp(`/${c}-${s}-${v}\\.webp$`), { timeout: 8000 });
    await expect(shownImg(page)).toHaveAttribute('alt', new RegExp(`${c} case with ${s} strap, ${v} view`, 'i'));
    if (!(c === 'obsidian' && s === 'carbon' && v === 'front')) await expect.poll(() => page.url()).toContain(`case=${c}&strap=${s}&view=${v}`); // defaults leave the URL untouched until the first change
    await expect(page.locator('.configurator__summary')).toContainText(new RegExp(c, 'i'));
  }
  expect(errors).toEqual([]);
});

test('shared URL restores state; invalid values fall back silently; nothing is reflected into the DOM', async ({ page }) => {
  await page.goto('/?case=champagne&strap=umber&view=back#make-time-yours');
  await expect(shownImg(page)).toHaveAttribute('src', /champagne-umber-back\.webp$/);
  await expect(page.locator('input[name="case"][value="champagne"]')).toBeChecked();
  const evil = '<img src=x onerror=window.__pwned=1>';
  await page.goto(`/?case=${encodeURIComponent(evil)}&strap=Umber&view=BACK`);
  await expect(shownImg(page)).toHaveAttribute('src', /obsidian-carbon-front\.webp$/);
  expect(await page.evaluate(() => (window as unknown as { __pwned?: number }).__pwned)).toBeUndefined();
  expect(await page.content()).not.toContain('onerror=window.__pwned');
});

test('reset is disabled at defaults, restores them otherwise, and announces', async ({ page }) => {
  await page.goto('/');
  const reset = page.getByRole('button', { name: 'Reset' });
  await reveal(page, '.configurator__actions');
  await expect(reset).toBeDisabled();
  await pick(page, 'case', 'champagne');
  await reveal(page, '.configurator__actions');
  await expect(reset).toBeEnabled();
  await reset.click();
  await expect(page.locator('input[name="case"][value="obsidian"]')).toBeChecked();
  await expect(page.locator('.configurator [role="status"]')).toHaveText(/Configuration reset|Showing obsidian/, { timeout: 8000 });
});

test('keyboard: arrow keys move within a radio group and update the image', async ({ page }) => {
  await page.goto('/');
  await page.locator('input[name="case"][value="obsidian"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('input[name="case"][value="titanium"]')).toBeChecked();
  await expect(shownImg(page)).toHaveAttribute('src', /titanium-carbon-front\.webp$/);
  await expect(page.locator('input[name="case"][value="titanium"]')).toBeFocused();
});

test('copy link writes the share URL to the clipboard', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions API');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.locator('#make-time-yours').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await pick(page, 'strap', 'umber');
  await expect(shownImg(page)).toHaveAttribute('src', /obsidian-umber-front/);
  await reveal(page, '.configurator__actions');
  await page.getByRole('button', { name: 'Copy link' }).click();
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toContain('strap=umber');
  expect(text).toContain('#make-time-yours');
  await expect(page.locator('.configurator [role="status"]')).toHaveText('Link copied');
});

test('copy link without clipboard permission shows a selectable field', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('denied')) }, configurable: true });
  });
  await page.goto('/');
  await reveal(page, '.configurator__actions');
  await page.getByRole('button', { name: 'Copy link' }).click();
  const field = page.getByLabel('Copy this link manually');
  await expect(field).toBeVisible();
  await expect(field).toHaveValue(/case=obsidian&strap=carbon&view=front/);
});

test('image failure: error + retry; second failure reverts the control', async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(800);
  await page.route('**/configurator/titanium-carbon-front.webp', (r) => r.abort());
  await pick(page, 'case', 'titanium');
  const alert = page.locator('.viewer__error');
  await expect(alert).toContainText("Couldn't load this finish");
  await expect(shownImg(page)).toHaveAttribute('src', /obsidian-carbon-front/); // previous image stays
  await alert.getByRole('button', { name: 'Retry' }).click();
  await expect(page.locator('input[name="case"][value="obsidian"]')).toBeChecked({ timeout: 8000 });
  await expect(alert).toBeHidden();
});

test('touch: tapping a swatch changes the finish (mobile project)', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('mobile'), 'touch only');
  await page.goto('/');
  await page.locator('#make-time-yours').scrollIntoViewIfNeeded();
  await reveal(page, '.segmented__option');
  await page.locator('.segmented__option', { hasText: 'Champagne' }).tap();
  await expect(shownImg(page)).toHaveAttribute('src', /champagne-carbon-front/);
  const h = await page.locator('.segmented__face').first().boundingBox();
  expect(h!.height).toBeGreaterThanOrEqual(44);
});
