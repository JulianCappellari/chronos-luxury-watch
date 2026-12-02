import { expect, test } from '@playwright/test';
import { watchErrors } from './helpers';

test('page loads, h1 visible, no console errors, no failed requests', async ({ page }) => {
  const errors = watchErrors(page);
  page.on('requestfailed', (r) => errors.push(`requestfailed ${r.url()}`));
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('h1')).toContainText('CHRONOS');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.waitForTimeout(1500);
  expect(errors).toEqual([]);
});

test('semantics: one h1, one h2 per chapter, landmarks, labelled nav', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toHaveCount(1);
  await expect(page.locator('main h2')).toHaveCount(5);
  await expect(page.locator('main')).toHaveCount(1);
  await expect(page.locator('footer')).toHaveCount(1);
  await expect(page.locator('nav[aria-label]').first()).toBeAttached();
  await expect(page.locator('fieldset > legend')).toHaveCount(3);
});
