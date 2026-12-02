import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { CHAPTER_IDS, expectNoHorizontalOverflow, goToChapterStart, waitForMotionReady, watchErrors } from './helpers';

const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'];

async function axeSerious(page: import('@playwright/test').Page) {
  const r = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
  return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test.describe('motion preference (RF-08)', () => {
  test('toggle to Reduced removes the sticky scenes without reload, persists, and garbage storage is ignored', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'toggle lives in the header on desktop');
    await page.goto('/');
    await waitForMotionReady(page);
    expect(await page.locator('section[data-motion="on"]').count()).toBeGreaterThanOrEqual(4);
    await page.getByRole('group', { name: 'Motion' }).getByRole('button', { name: 'Reduced' }).click();
    await expect(page.locator('section[data-motion="on"]')).toHaveCount(0, { timeout: 8000 });
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    expect(await page.evaluate(() => localStorage.getItem('chronos:motion'))).toBe('reduced');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'reduced');
    await page.waitForTimeout(1500);
    await expect(page.locator('section[data-motion="on"]')).toHaveCount(0);
    // back to Full rebuilds the scenes
    await page.getByRole('group', { name: 'Motion' }).getByRole('button', { name: 'Full' }).click();
    await waitForMotionReady(page);
    // garbage is ignored
    await page.evaluate(() => localStorage.setItem('chronos:motion', '<script>1</script>'));
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-motion', 'full');
  });

  test('OS reduced motion disables the toggle and videos do not autoplay', async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.waitForTimeout(1200);
    await expect(page.getByRole('group', { name: 'Motion' }).getByRole('button', { name: 'Full' })).toBeDisabled();
    await page.locator('#heart-of-time').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1500);
    const playing = await page.evaluate(() => [...document.querySelectorAll('video')].some((v) => !v.paused));
    expect(playing).toBe(false);
    await ctx.close();
  });
});

test.describe('no JavaScript (RF-11)', () => {
  test.use({ javaScriptEnabled: false });
  test('six chapters with images and text; configurator default; lit hero', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('main h2')).toHaveCount(5);
    for (const id of CHAPTER_IDS) {
      const imgs = page.locator(`#${id} img:visible, #${id} svg:visible`);
      expect(await imgs.count(), `${id} has a visible image`).toBeGreaterThan(0);
    }
    await expect(page.locator('.origin__dark')).toBeHidden();
    await expect(page.locator('.viewer__img')).toHaveAttribute('src', /obsidian-carbon-front\.webp$/);
    await expect(page.locator('#make-time-yours')).toContainText('Interactive configurator requires JavaScript');
    await expect(page.locator('.precision__parts li')).toHaveCount(6);
    await expect(page.locator('.station__text')).toHaveCount(3);
  });
});

test.describe('accessibility (axe, WCAG 2.2 AA tags)', () => {
  test('static edition (reduced motion): no serious or critical violations', async ({ browser }, info) => {
    const mobile = info.project.name.startsWith('mobile');
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('/');
    await page.waitForTimeout(1500);
    expect(await axeSerious(page)).toEqual([]);
    await ctx.close();
  });

  test('motion edition at each chapter: no serious or critical violations', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'desktop sweep; mobile covered by the static run');
    await page.goto('/');
    await waitForMotionReady(page);
    for (const id of CHAPTER_IDS) {
      await goToChapterStart(page, id, 120);
      expect(await axeSerious(page), id).toEqual([]);
    }
  });

  test('focus is visible, targets are >= 24px, and focus is never hidden under the header', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'desktop keyboard run');
    await page.goto('/');
    await waitForMotionReady(page);
    const seen = new Set<string>();
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      const r = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        if (!el || el === document.body) return null;
        const b = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const outline = parseFloat(cs.outlineWidth) > 0 && cs.outlineStyle !== 'none';
        const radioFace = el.matches('input[type=radio]') ? getComputedStyle(el.nextElementSibling as Element).outlineStyle !== 'none' : false;
        const header = document.querySelector('.site-header')!.getBoundingClientRect();
        const covered = b.top < header.bottom - 1 && b.bottom > header.top && !el.closest('.site-header') && !el.closest('.skip-links');
        return { tag: el.tagName + '.' + el.className, w: b.width, h: b.height, outline: outline || radioFace, covered, visible: b.width > 0 };
      });
      if (!r || !r.visible) continue;
      seen.add(r.tag);
      expect(r.outline, `focus ring on ${r.tag}`).toBe(true);
      expect(r.covered, `focus hidden by header: ${r.tag}`).toBe(false);
    }
    expect(seen.size, [...seen].join(", ")).toBeGreaterThan(6);
  });
});

test.describe('layout and runtime hygiene', () => {
  test('no horizontal overflow at 375/390/768/1024/1440/1920/2560 (static and motion)', async ({ browser }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'viewport sweep runs once on the desktop project');
    test.setTimeout(240_000);
    for (const w of [375, 390, 768, 1024, 1440, 1920, 2560]) {
      for (const reduced of [true, false]) {
        const ctx = await browser.newContext({ viewport: { width: w, height: w < 768 ? 800 : 900 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
        const page = await ctx.newPage();
        await page.goto('/');
        await page.waitForTimeout(reduced ? 600 : 2200);
        await expectNoHorizontalOverflow(page);
        await ctx.close();
      }
    }
  });

  test('full scroll-through: no console errors, no third-party requests', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'desktop run');
    const errors = watchErrors(page);
    const foreign: string[] = [];
    const origin = new URL(info.project.use.baseURL!).origin;
    page.on('request', (r) => {
      const u = r.url();
      if (!u.startsWith(origin) && !u.startsWith('data:') && !u.startsWith('blob:')) foreign.push(u);
    });
    await page.goto('/');
    await waitForMotionReady(page);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 700) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(120);
    }
    expect(errors).toEqual([]);
    expect(foreign).toEqual([]);
  });


  test('CLS stays <= 0.05 across load and a full scroll-through (sticky scenes, no pin flips)', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'measured on desktop; mobile measured in docs/performance');
    await page.addInitScript(() => {
      (window as unknown as { __cls: number }).__cls = 0;
      new PerformanceObserver((l) => {
        for (const e of l.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) if (!e.hadRecentInput) (window as unknown as { __cls: number }).__cls += e.value;
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('/');
    await waitForMotionReady(page);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 300) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(40);
    }
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBeLessThanOrEqual(0.05);
  });

  test('idle: no animation-frame callbacks after 3s at rest', async ({ page }, info) => {
    test.skip(info.project.name.startsWith('mobile'), 'desktop run');
    // KNOWN FAIL (documented in RISK_REGISTER/limitations): GSAP 3.15.1 ScrollTrigger runs a perpetual rAF keep-alive
    // (`_rafBugFix`) and its ticker while any ScrollTrigger exists. Application code has no loops at rest (verified by stack
    // sampling: every callback originates in the GSAP chunk). The test stays so a future GSAP/engine change flips it.
    test.fail(true, 'GSAP ScrollTrigger keep-alive rAF loop');
    await page.addInitScript(() => {
      const w = window as unknown as { __raf: number };
      w.__raf = 0;
      const orig = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb: FrameRequestCallback) => {
        w.__raf++;
        return orig(cb);
      };
    });
    await page.goto('/');
    await waitForMotionReady(page);
    await goToChapterStart(page, 'make-time-yours', 0);
    await page.waitForTimeout(3500);
    const before = await page.evaluate(() => (window as unknown as { __raf: number }).__raf);
    await page.waitForTimeout(3000);
    const after = await page.evaluate(() => (window as unknown as { __raf: number }).__raf);
    expect(after - before, `rAF calls in 3s idle`).toBeLessThanOrEqual(3);
  });
});
