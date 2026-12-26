import { expect, test, type Page } from '@playwright/test';
import { fakeTurnstile, keepMoving, pick, roomReady, start, watchErrors } from './helpers.ts';

const navOpacity = (page: Page) => page.locator('#nav').evaluate(e => +getComputedStyle(e).opacity);
const listShows = async (page: Page) => {
  await expect.poll(() => navOpacity(page)).toBe(1);
  await expect(page.getByRole('navigation').getByRole('button', { name: 'Write to me' })).toBeVisible();
  await expect(page.locator('#skip')).toBeVisible();
};

for (const [name, viewport] of [['desktop', { width: 1440, height: 810 }], ['phone', { width: 390, height: 780 }]] as const)
  test(`the letter on the desk opens when clicked, ${name}`, async ({ page }) => {
    const errors = watchErrors(page); await keepMoving(page); await fakeTurnstile(page); await page.setViewportSize(viewport);
    await start(page); await roomReady(page); await pick(page, 'letter');
    await expect(page.getByRole('heading', { name: 'Write to me' })).toBeVisible();
    expect(errors).toEqual([]);
  });

test('pointing at the lamp names it', async ({ page }) => {
  await keepMoving(page);   await start(page); await roomReady(page); await pick(page, 'lamp', false);
  await expect(page.locator('#tag')).toHaveText('Lamp'); await expect(page.locator('#tag')).toHaveClass(/on/);
});

test('the list of objects appears only for keyboards', async ({ page }) => {
  await keepMoving(page);   await start(page); await roomReady(page);
  expect(await navOpacity(page)).toBe(0);
  await page.keyboard.press('Tab'); await expect.poll(() => navOpacity(page)).toBe(1);
});

test.describe('on a sharp screen', () => {
  test.use({ deviceScaleFactor: 2 });
  test('Low and High change how much is drawn', async ({ page }) => {
    const errors = watchErrors(page), width = () => page.locator('#room').evaluate((c: HTMLCanvasElement) => c.width);
    await keepMoving(page); await page.goto('/'); await roomReady(page); await page.getByRole('button', { name: 'Settings' }).click();
    await page.getByText('Low', { exact: true }).click(); await expect.poll(width).toBe(1440);
    await page.getByText('High', { exact: true }).click(); await expect.poll(width).toBe(2880);
    await page.waitForTimeout(300); expect(errors).toEqual([]);
  });
});

test('without 3D, the list and the résumé are offered', async ({ page }) => {
  await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, ...a: unknown[]) { return /webgl/.test(k) ? null : real.call(this, k as '2d', ...a as []); } as typeof real; });
  await start(page); await listShows(page);
});

test('when 3D stops while playing, the list takes over', async ({ page }) => {
  await keepMoving(page);   await start(page); await roomReady(page);
  await page.locator('#room').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext());
  await listShows(page);
});

test('a computer far too slow for the room gets a still picture and the list, and can switch it back on', async ({ page }) => {
  // Every picture takes a quarter of a second
  await page.addInitScript(() => { const real = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => real(t => { const end = performance.now() + 250; while (performance.now() < end); f(t); }); });
  await start(page); await roomReady(page); await expect(page.locator('body')).toHaveClass(/flat/, { timeout: process.env.CI ? 90_000 : 40_000 }); await listShows(page);
  await expect(page.locator('#say')).toContainText('it now stands still');
  // The magnifying glass is put away, and the ordinary pointer is back
  await page.mouse.move(700, 400); await page.mouse.move(710, 410); await expect(page.locator('#lens .glass')).toBeHidden(); expect(await page.locator('#room').evaluate(e => getComputedStyle(e).cursor)).not.toBe('none');
  await page.getByRole('navigation').getByRole('button', { name: 'Phone' }).click(); await expect(page.getByRole('heading', { name: 'Someone is on the line' })).toBeVisible(); await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Settings' }).click(); await page.getByText('Low', { exact: true }).click(); await expect(page.locator('body')).not.toHaveClass(/flat/);
});
