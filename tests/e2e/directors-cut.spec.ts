import { expect, test, type Route } from '@playwright/test';
import { goToChapterStart, waitForMotionReady } from './helpers';

test('the finish inspection loads on demand and tracks the displayed configuration', async ({ page }) => {
  const plates: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/inspection/')) plates.push(request.url());
  });
  await page.goto('/#make-time-yours');
  const inspect = page.getByRole('button', { name: 'Inspect finish' });
  await expect(inspect).toBeVisible();
  expect(plates).toEqual([]);
  await inspect.click();
  await expect(page.locator('.viewer__detail')).toHaveAttribute('src', /inspection\/obsidian-carbon-front\.webp$/);

  await page.locator('label').filter({ has: page.locator('input[name="case"][value="champagne"]') }).click();
  await expect(page.locator('.viewer__detail')).toHaveAttribute('src', /inspection\/champagne-carbon-front\.webp$/);
  await page.getByRole('button', { name: 'Show full watch' }).click();
  await expect(page.locator('.viewer__detail')).toHaveCount(0);
  await expect(page.locator('.viewer__img:not(.viewer__img--prev)')).toHaveAttribute('src', /champagne-carbon-front\.webp$/);
});

test('the initial configurator image reports failure and can be retried', async ({ page }) => {
  const image = '**/configurator/obsidian-carbon-front.webp';
  await page.route(image, (route) => route.abort());
  await page.goto('/#make-time-yours');
  await expect(page.locator('.viewer__error')).toBeVisible();
  await page.unroute(image);
  await page.locator('.viewer__error').getByRole('button').click();
  await expect(page.locator('.viewer__img:not(.viewer__img--prev)')).toBeVisible();
  await expect(page.locator('.viewer')).toHaveAttribute('data-status', 'ready');
});

test('data saving retains the lit opening and skips optical sequences', async ({ page }) => {
  const frames: string[] = [];
  page.on('request', (request) => {
    if (/\/sequences\/(layers|sapphire)\//.test(request.url())) frames.push(request.url());
  });
  await page.addInitScript(() => Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } }));
  await page.goto('/');
  await expect(page.locator('.origin')).toHaveAttribute('data-engine', 'poster');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.locator('.origin')).not.toHaveAttribute('data-motion', 'on');
  await goToChapterStart(page, 'beyond-precision', 0);
  await expect(page.locator('.precision__fallback')).toBeVisible();
  expect(frames).toEqual([]);
});

test('a restricted storage getter leaves the six chapters available', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new DOMException('Storage unavailable', 'SecurityError'); },
  }));
  await page.goto('/');
  await expect(page.locator('main > section')).toHaveCount(6);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('the desktop iris shows the rendered camera passage after scroll intent', async ({ page }, info) => {
  test.skip(info.project.name.startsWith('mobile'), 'The portrait edition uses a lighter still inside the iris.');
  await page.goto('/');
  await waitForMotionReady(page);
  await page.evaluate(() => window.scrollTo(0, innerHeight * .10));
  await expect(page.locator('.origin__passage[data-ready="true"]')).toBeAttached();
  await page.evaluate(() => window.scrollTo(0, innerHeight * .56));
  await expect(page.locator('.origin__stage')).toHaveAttribute('data-iris', 'on');
});

test('a slow sapphire sequence leaves the Heart clip available when scrolling ahead', async ({ page }, info) => {
  test.skip(info.project.name.startsWith('mobile'), 'The portrait edition does not request the sapphire sequence.');
  const held: Route[] = [];
  await page.route('**/sequences/sapphire/**', (route) => { held.push(route); });
  try {
    await page.goto('/');
    await waitForMotionReady(page);
    await page.evaluate(() => window.scrollTo(0, innerHeight * .15));
    await expect.poll(() => held.length).toBe(3);
    await goToChapterStart(page, 'heart-of-time', 80);
    await expect(page.locator('.heart__video')).toHaveAttribute('data-media-state', /playing|ended/);
    expect(held).toHaveLength(3);
  } finally {
    await Promise.allSettled(held.map((route) => route.abort()));
  }
});
