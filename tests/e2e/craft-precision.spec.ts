import { expect, test } from '@playwright/test';
import { expectNoHorizontalOverflow, goToChapterStart, waitForMotionReady } from './helpers';

/** Scroll position (in viewport heights, relative to the top of Precision) where the Craft pull-back plays. */
const at = (page: import('@playwright/test').Page, vh: number) => goToChapterStart(page, 'beyond-precision', 0).then(() => page.evaluate((v) => window.scrollBy(0, v * innerHeight), vh)).then(() => page.waitForTimeout(1300));

test.describe('Craft → Precision', () => {
  test('the strap macro pulls back into the frame where Precision starts', async ({ page }) => {
    await page.goto('/');
    await waitForMotionReady(page);
    await expect(page.locator('.craft')).toHaveAttribute('data-bridge', 'on');
    await goToChapterStart(page, 'crafted-to-perfection', 0);
    await page.waitForTimeout(600);
    // The four plates are in place and the frames do not load before the second plate.
    await expect(page.locator('.craft__bridge')).toHaveAttribute('data-on', 'false');

    await at(page, -0.45); // mid pull-back
    await expect(page.locator('.craft__bridge')).toHaveAttribute('data-on', 'true', { timeout: 15_000 });
    await expect(page.locator('.precision')).toHaveAttribute('data-live', 'false');
    await expect(page.locator('.craft')).toBeVisible();
    // The header keeps naming Craft until Precision is live.
    expect(await page.evaluate(() => new URL(location.href).hash)).not.toBe('#beyond-precision');

    await at(page, 0); // Precision's own pin starts here
    await expect(page.locator('.precision')).toHaveAttribute('data-live', 'true');
    const rects = await page.evaluate(() => {
      const r = (s: string) => { const b = document.querySelector(s)!.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round); };
      return { bridge: r('.craft__bridge'), canvas: r('.precision__canvas-wrap') };
    });
    for (let i = 0; i < 4; i++) expect(Math.abs(rects.bridge[i]! - rects.canvas[i]!), `rect[${i}] ${rects.bridge} vs ${rects.canvas}`).toBeLessThanOrEqual(3);

    // Back up: Precision hides, the pull-back is still there, then the plates return.
    await at(page, -0.45);
    await expect(page.locator('.precision')).toHaveAttribute('data-live', 'false');
    await goToChapterStart(page, 'crafted-to-perfection', 700);
    await page.waitForTimeout(1200);
    await expect(page.locator('.craft__bridge')).toHaveAttribute('data-on', 'false');
  });

  test('chapter links and the index still land on the right scenes', async ({ page }) => {
    await page.goto('/#beyond-precision');
    await waitForMotionReady(page);
    await page.waitForTimeout(1200);
    const top = await page.evaluate(() => document.getElementById('beyond-precision')!.getBoundingClientRect().top);
    expect(Math.abs(top)).toBeLessThan(4);
    await expect(page.locator('.precision')).toHaveAttribute('data-live', 'true');
    await page.goto('/#crafted-to-perfection');
    await page.reload();
    await waitForMotionReady(page);
    await page.waitForTimeout(1200);
    await expect(page.locator('.craft')).toHaveAttribute('data-motion', 'on');
  });

  test('every layer can be reached from the list with the pointer or the keyboard', async ({ page }, info) => {
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'beyond-precision', 0);
    await expect(page.locator('.precision')).toHaveAttribute('data-canvas', 'on', { timeout: 15_000 });
    await page.waitForTimeout(900);
    const parts = page.locator('.precision__parts button');
    await expect(parts).toHaveCount(6);
    for (const i of [2, 5, 0, 4]) {
      const box = (await parts.nth(i).boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(40);
      expect(box.width).toBeGreaterThanOrEqual(40);
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      if (info.project.name.startsWith('mobile')) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y);
      await expect(page.locator('.precision')).toHaveAttribute('data-stage', String(i), { timeout: 8000 });
      await expect(parts.nth(i)).toHaveAttribute('aria-current', 'step');
    }
    await parts.nth(4).focus();
    await page.keyboard.press('Home');
    await expect(page.locator('.precision')).toHaveAttribute('data-stage', '0', { timeout: 8000 });
    await page.keyboard.press('End');
    await expect(page.locator('.precision')).toHaveAttribute('data-stage', '5', { timeout: 8000 });
    await expect(parts.nth(5)).toBeFocused();
    await expect(parts.nth(5)).toHaveCSS('outline-style', 'solid');
    const sizes = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.precision__stage button, .precision__count, .precision__tag')].filter((e) => e.offsetParent).map((e) => parseFloat(getComputedStyle(e).fontSize)));
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(14);
  });

  for (const width of [320, 390, 1440]) {
    test(`Precision fits at ${width} px with every layer control in view`, async ({ page }, info) => {
      test.skip(info.project.name.startsWith('mobile') !== (width < 1000), 'width belongs to the other project');
      await page.setViewportSize({ width, height: width === 320 ? 568 : width === 390 ? 844 : 900 });
      await page.goto('/');
      await waitForMotionReady(page);
      await goToChapterStart(page, 'beyond-precision', 0);
      await expect(page.locator('.precision')).toHaveAttribute('data-canvas', 'on', { timeout: 15_000 });
      await page.waitForTimeout(900);
      await expectNoHorizontalOverflow(page);
      const inside = await page.evaluate(() => {
        const h = innerHeight;
        return [...document.querySelectorAll<HTMLElement>('.precision__stepper button, .precision__parts button')].map((b) => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= h && r.left >= 0 && r.right <= innerWidth; });
      });
      expect(inside.every(Boolean), JSON.stringify(inside)).toBe(true);
    });
  }

  test('data saving skips the pull-back frames and keeps the plates', async ({ page }) => {
    const frames: string[] = [];
    page.on('request', (r) => { if (/\/sequences\/bridge\//.test(r.url())) frames.push(r.url()); });
    await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
    await page.goto('/');
    await goToChapterStart(page, 'crafted-to-perfection', 0);
    await page.waitForTimeout(800);
    await expect(page.locator('.craft')).not.toHaveAttribute('data-bridge', 'on');
    await expect(page.locator('.craft__bridge')).toHaveCount(0);
    expect(frames).toEqual([]);
  });

  test('reduced motion shows the static pull-back figure between the plates and the layers', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.waitForTimeout(800);
    const still = page.locator('.craft__bridge-still');
    await expect(still).toBeVisible();
    await expect(still.locator('img')).toHaveAttribute('src', /sequences\/bridge\/15\.webp$/);
    await expect(page.locator('.craft__bridge')).toHaveCount(0);
    await expect(page.locator('.precision__parts li')).toHaveCount(6);
    await expect(page.locator('.precision__part-text').first()).toBeVisible();
  });
});
