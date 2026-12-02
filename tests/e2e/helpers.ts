import { expect, type Page } from '@playwright/test';

export const CHAPTER_IDS = ['the-origin', 'heart-of-time', 'crafted-to-perfection', 'beyond-precision', 'make-time-yours', 'final-moment'] as const;

/** Collects console errors, page errors and failed requests. */
export function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    const t = m.text();
    if (/GL Driver Message|GPU stall|WebGL/.test(t)) return; // software GL chatter
    errors.push(t);
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

/** Wait until GSAP loaded and the sticky scenes are active (motion edition). */
export async function waitForMotionReady(page: Page) {
  await page.waitForFunction(() => document.querySelectorAll('section[data-motion="on"]').length >= 4, null, { timeout: 15_000 });
  await page.waitForTimeout(400);
}

export async function goToChapterStart(page: Page, id: string, offset = 0) {
  await page.evaluate(
    ([cid, off]) => {
      const el = document.getElementById(cid as string)!;
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + (off as number));
    },
    [id, offset],
  );
  await page.waitForTimeout(700);
}

export async function expectNoHorizontalOverflow(page: Page) {
  const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(o.sw, `scrollWidth ${o.sw} > innerWidth ${o.iw}`).toBeLessThanOrEqual(o.iw);
}

export const isMobileProject = (name: string) => name.startsWith('mobile');
