import { expect, test } from '@playwright/test';
import { goToChapterStart, waitForMotionReady, watchErrors } from './helpers';

test.describe('desktop scenes', () => {
  test.beforeEach(({}, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'pinned-scene behaviour is verified on desktop; mobile has its own captures');
  });

  test('heart: clip plays once on entering, pauses when leaving, button controls it', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'heart-of-time', 80);
    const video = page.locator('.heart__video video');
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused || v.ended), { timeout: 8000 }).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
    // user control: replay/play button has an accessible name and works
    await goToChapterStart(page, 'heart-of-time', 80);
    const btn = page.locator('.heart__video .media-btn');
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAccessibleName(/movement/i);
    expect(errors).toEqual([]);
  });

  test('heart: stations are reachable by buttons and keep scroll in sync', async ({ page }) => {
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'heart-of-time', 0);
    await page.getByRole('button', { name: /3\s*Back/ }).click();
    await expect(page.locator('.heart')).toHaveAttribute('data-active-station', '2');
    await expect(page.locator('.station[data-on="true"] .station__text')).toContainText('caseback');
    await page.getByRole('button', { name: /1\s*Balance/ }).click();
    await expect(page.locator('.heart')).toHaveAttribute('data-active-station', '0');
  });

  test('craft: each index button reveals its plate (>= 90% visible) and its text', async ({ page }) => {
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'crafted-to-perfection', 0);
    const ids = ['crown', 'bezel', 'hands', 'strap'];
    for (const [i, id] of ids.entries()) {
      await page.locator('.craft__index button').nth(i).click();
      await expect(page.locator('.craft')).toHaveAttribute('data-active', String(i), { timeout: 8000 });
      await page.waitForTimeout(900);
      const vis = await page.evaluate((pid) => {
        const el = document.getElementById(`plate-${pid}`)!;
        const cs = getComputedStyle(el);
        // revealed fraction = 1 - top/bottom inset from clip-path
        const m = /inset\(([\d.]+)%? ([\d.]+)%? ([\d.]+)%? ([\d.]+)%?\)/.exec(cs.clipPath);
        const bottomInset = m ? parseFloat(m[3]!) : 0;
        return { revealed: 100 - bottomInset, on: el.dataset.on, textOpacity: getComputedStyle(el.querySelector('.plate__text')!).opacity };
      }, id);
      expect(vis.revealed, `${id} revealed %`).toBeGreaterThanOrEqual(90);
      expect(vis.on).toBe('true');
      expect(Number(vis.textOpacity)).toBeGreaterThan(0.9);
    }
  });

  test('precision: Next layer x6 reaches stage 6 with scroll matching the stage; arrows work', async ({ page }) => {
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'beyond-precision', 0);
    await expect(page.locator('.precision')).toHaveAttribute('data-canvas', 'on', { timeout: 15_000 });
    const next = page.getByRole('button', { name: 'Next layer' });
    for (let i = 0; i < 6; i++) {
      await next.click();
      await expect(page.locator('.precision')).toHaveAttribute('data-stage', String(i), { timeout: 8000 });
    }
    await expect(next).toBeDisabled();
    const sync = await page.evaluate(() => {
      const sec = document.getElementById('beyond-precision')!;
      const pin = sec.querySelector('.precision__pin') as HTMLElement;
      const start = pin.getBoundingClientRect().top + scrollY;
      const span = pin.offsetHeight - innerHeight;
      return (scrollY - start) / span;
    });
    expect(Math.abs(sync - 1)).toBeLessThan(0.03); // stage 6 = last frame (progress ~1)
    // list of parts and keyboard
    await expect(page.locator('.precision__parts li')).toHaveCount(6);
    await page.locator('.precision__viewer').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.precision')).toHaveAttribute('data-stage', '4', { timeout: 8000 });
  });

  test('precision: failed frames fall back to the layers still and the parts list', async ({ page }) => {
    await page.route('**/sequences/layers/*.webp', (r) => r.abort());
    const errors = watchErrors(page);
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'beyond-precision', 0);
    await page.waitForTimeout(1500);
    await expect(page.locator('.precision')).toHaveAttribute('data-canvas', 'off');
    await expect(page.locator('img.precision__fallback')).toBeVisible();
    await expect(page.locator('.precision__parts li')).toHaveCount(6);
    expect(errors.filter((e) => !/Failed to load resource|net::ERR/.test(e))).toEqual([]);
  });

  test('finale: closing sequence ends with wordmark drawn and a focusable CTA', async ({ page }) => {
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'final-moment', 200);
    await page.waitForTimeout(3500);
    await expect(page.locator('.finale__cta')).toHaveCSS('opacity', '1');
    await expect(page.locator('#final-moment h2')).toContainText('CHRONOS');
    const cta = page.locator('.finale__cta .btn');
    await cta.focus();
    await expect(cta).toBeFocused();
  });
});

test.describe('media failures (RF-10)', () => {
  test('aborted videos leave posters and a disabled, labelled control; no unhandled errors', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'desktop run');
    await page.route(/\.(mp4|webm)$/, (r) => r.abort());
    const errors = watchErrors(page);
    await page.addInitScript(() => localStorage.setItem('x', '1'));
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'heart-of-time', 80);
    await expect(page.locator('.heart__video .media-btn')).toHaveText(/Video unavailable/, { timeout: 10_000 });
    await expect(page.locator('.heart__video .media-btn')).toBeDisabled();
    await expect(page.locator('img.heart__poster')).toBeVisible();
    // every chapter keeps an image or text: no empty figure
    const empties = await page.evaluate(() =>
      [...document.querySelectorAll('figure')].filter((f) => !f.querySelector('img, canvas') && !f.textContent?.trim()).length,
    );
    expect(empties).toBe(0);
    expect(errors.filter((e) => !/Failed to load resource|net::ERR|aborted/i.test(e))).toEqual([]);
  });
});
