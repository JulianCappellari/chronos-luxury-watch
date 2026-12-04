import { expect, test } from '@playwright/test';
import { isMobileProject, watchErrors } from './helpers';

test.describe('hero (motion on)', () => {
  // Headless Chromium here does not register the poster as an LCP candidate (the lede text is reported instead), so the
  // LCP value itself is NOT_RUN. What we can verify: the poster is the prioritised, eager, first hero image.
  test('poster is the prioritised hero image: eager, high priority, requested before the macro/video', async ({ page }, info) => {
    const order: string[] = [];
    page.on('request', (r) => {
      const u = r.url();
      if (/\/assets\/chronos\/(hero|mobile|movement|video)\//.test(u)) order.push(u.split('/assets/chronos/')[1]!);
    });
    await page.goto('/');
    const img = page.locator('img.origin__poster');
    await expect(img).toHaveAttribute('fetchpriority', 'high');
    await expect(img).toHaveAttribute('loading', 'eager');
    await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    await page.waitForTimeout(1500);
    const mobile = isMobileProject(info.project.name);
    const first = order.find((u) => /origin-(desktop|silhouette)|origin-cut/.test(u));
    expect(first, `requests: ${order.join(', ')}`).toBeTruthy();
    const macroIdx = order.findIndex((u) => u.includes('heart-macro'));
    if (macroIdx >= 0) expect(order.indexOf(first!)).toBeLessThan(macroIdx);
    expect(order.some((url) => mobile ? /origin-cut(-compact)?\.webp$/.test(url) : url.endsWith('origin-desktop.webp'))).toBe(true);
  });

  test('engine: shader on desktop, clip on mobile; skip intro works from the keyboard', async ({ page }, info) => {
    const errors = watchErrors(page);
    await page.goto('/');
    const mobile = isMobileProject(info.project.name);
    if (mobile) {
      await expect(page.locator('.origin')).toHaveAttribute('data-engine', 'video');
      await expect(page.locator('.origin__video video').first()).toBeAttached({ timeout: 10_000 });
      await expect(page.locator('.origin__video source[src$="origin.webm"]')).toHaveCount(0); // mobile uses the vertical mp4 only
      await expect(page.locator('.origin__video source[src$="origin-cut-mobile.mp4"]')).toHaveCount(1);
    } else {
      await expect(page.locator('.origin')).toHaveAttribute('data-engine', 'shader');
      await expect(page.locator('.origin')).toHaveAttribute('data-shader-ready', 'true', { timeout: 15_000 });
      await expect(page.locator('canvas.origin__canvas')).toHaveAttribute('data-ready', 'true');
      const skip = page.getByRole('button', { name: 'Skip intro' });
      await expect(skip).toBeVisible();
      await skip.focus();
      await page.keyboard.press('Enter');
      await expect(page.locator('.origin')).toHaveAttribute('data-lit', 'true');
      await expect(page.locator('h1')).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('without WebGL2 the clip is used and there are no errors', async ({ page }, info) => {
    test.skip(isMobileProject(info.project.name), 'mobile always uses the clip');
    const errors = watchErrors(page);
    await page.addInitScript(() => {
      const orig = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...a: unknown[]) {
        if (type === 'webgl2') return null;
        return (orig as (...x: unknown[]) => unknown).call(this, type, ...a);
      } as typeof orig;
    });
    await page.goto('/');
    await expect(page.locator('.origin')).toHaveAttribute('data-engine', 'video');
    await expect(page.locator('canvas.origin__canvas')).toHaveCount(0);
    await expect(page.locator('.origin__video video')).toBeAttached({ timeout: 10_000 });
    expect(errors).toEqual([]);
  });

  test('texture failure falls back to the lit poster without unhandled errors', async ({ page }, info) => {
    test.skip(isMobileProject(info.project.name), 'shader is desktop only');
    const errors = watchErrors(page);
    await page.route('**/textures/origin-desktop-depth.png', (r) => r.abort());
    await page.goto('/');
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.heroFallback)).toBeTruthy();
    await expect(page.locator('h1')).toBeVisible();
    expect(errors.filter((e) => !/Failed to load resource|net::ERR/.test(e))).toEqual([]);
  });

  test('slow textures fall back with hero:shader-timeout', async ({ page }, info) => {
    test.skip(isMobileProject(info.project.name), 'shader is desktop only');
    await page.route('**/textures/origin-desktop-mask.png', async (r) => {
      await new Promise((res) => setTimeout(res, 3500));
      await r.continue().catch(() => {});
    });
    await page.goto('/');
    await expect.poll(() => page.evaluate(() => document.documentElement.dataset.heroFallback), { timeout: 8000 }).toBe('hero:shader-timeout');
  });
});

test.describe('hero (reduced motion)', () => {
  test.use({ reducedMotion: 'reduce' });
  test('lit poster, no canvas, no video, no sticky scenes, no skip button', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.origin')).toHaveAttribute('data-engine', 'poster');
    await expect(page.locator('canvas.origin__canvas')).toHaveCount(0);
    await expect(page.locator('.origin__video')).toHaveCount(0);
    await expect(page.locator('section[data-motion="on"]')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveClass(/js-motion/);
    await expect(page.locator('.origin__poster')).toBeVisible();
    await expect(page.locator('.origin__dark')).toBeHidden();
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Skip intro' })).toHaveCount(0);
  });
});
