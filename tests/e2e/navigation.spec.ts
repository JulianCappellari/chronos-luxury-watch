import { expect, test } from '@playwright/test';
import { CHAPTER_IDS, waitForMotionReady } from './helpers';

test('desktop index: each link brings its chapter into view with the right aria-current', async ({ page }, info) => {
  test.skip(info.project.name.startsWith('mobile'), 'mobile uses the dialog (next test)');
  await page.goto('/');
  await waitForMotionReady(page);
  const nav = page.getByRole('navigation', { name: 'Chapters' });
  for (const [i, id] of CHAPTER_IDS.entries()) {
    await nav.locator('a').nth(i).click();
    await page.waitForTimeout(1800); // smooth scroll + pins
    const heading = page.locator(`#${id} h1, #${id} h2`).first();
    const box = await heading.boundingBox();
    expect(box, `${id} heading box`).not.toBeNull();
    expect(box!.y + box!.height, `${id} heading bottom`).toBeGreaterThan(0);
    expect(box!.y, `${id} heading top`).toBeLessThan(page.viewportSize()!.height);
    await expect(nav.locator('a[aria-current="true"]')).toHaveCount(1);
    await expect(nav.locator('a').nth(i)).toHaveAttribute('aria-current', 'true');
  }
});

test('mobile: Chapters dialog opens, navigates, closes with Escape and returns focus', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('mobile'), 'dialog is the mobile navigation');
  await page.goto('/');
  await waitForMotionReady(page);
  const opener = page.getByRole('button', { name: 'Chapters' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Chapters' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await opener.click();
  await dialog.getByRole('link', { name: /Make Time Yours/ }).click();
  await page.waitForTimeout(1800);
  const box = await page.locator('#make-time-yours h2').boundingBox();
  expect(box!.y).toBeLessThan(page.viewportSize()!.height);
  expect(box!.y + box!.height).toBeGreaterThan(0);
});

test('hash on load positions the chapter; back after an index click keeps a hash', async ({ page }, info) => {
  test.skip(info.project.name.startsWith('mobile'), 'covered on desktop');
  await page.goto('/#beyond-precision');
  await page.waitForTimeout(3000);
  const top = await page.evaluate(() => {
    return document.getElementById('beyond-precision')!.getBoundingClientRect().top;
  });
  expect(Math.abs(top)).toBeLessThan(40);
  await page.getByRole('navigation', { name: 'Chapters' }).locator('a').nth(0).click();
  await page.waitForTimeout(1800);
  await page.goBack();
  await page.waitForTimeout(1500);
  expect(page.url()).toContain('#beyond-precision');
});
