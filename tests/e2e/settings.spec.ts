import { expect, test, type Page } from '@playwright/test';
import { start } from './helpers.ts';

const level = (page: Page) => page.evaluate(() => document.documentElement.dataset.level);
const box = (page: Page) => page.getByRole('dialog', { name: 'Fuse box' });

test('the fuse box opens before and after entering the office', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings' }).click();
  await expect(box(page)).toBeVisible();
  await page.keyboard.press('Escape'); await expect(box(page)).toBeHidden();
  await expect(page.getByRole('button', { name: 'Settings' })).toBeFocused();
  await page.locator('#start').click();
  await page.getByRole('button', { name: 'Settings' }).press('Enter');
  await expect(box(page)).toBeVisible();
});

test('graphics change at once and are remembered', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Settings' }).click();
  await expect(page.getByRole('radio', { name: 'Auto' })).toBeChecked();
  await page.getByText('Low', { exact: true }).click(); expect(await level(page)).toBe('low');
  await page.getByText('High', { exact: true }).click(); expect(await level(page)).toBe('high');
  await page.getByRole('radio', { name: 'High' }).press('ArrowLeft'); expect(await level(page)).toBe('low');
  await page.reload(); expect(await level(page)).toBe('low');
});

test('sound is off until switched on', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Settings' }).click();
  const s = page.getByRole('switch', { name: 'Sound' });
  await expect(s).not.toBeChecked(); await s.click(); await expect(s).toBeChecked();
});

test('less motion is applied and remembered', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('switch', { name: 'Less motion' }).click();
  await expect(page.locator('body')).toHaveClass(/calm/);
  await page.reload(); await expect(page.locator('body')).toHaveClass(/calm/);
});

test('changing language opens the other address and keeps the settings', async ({ page }) => {
  await start(page); await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByText('Low', { exact: true }).click();
  await page.getByRole('link', { name: 'हिन्दी' }).click();
  await expect(page).toHaveURL(/\/hi\/$/);
  await expect(page.locator('html')).toHaveAttribute('data-level', 'low');
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  test('the fuse box fits', async ({ page }) => {
    await page.goto('/'); await page.locator('#tools').tap(); await expect(box(page)).toBeVisible();
    await page.getByText('Low', { exact: true }).tap(); expect(await level(page)).toBe('low');
    expect(await page.evaluate(() => document.querySelector('#panel')!.scrollWidth <= document.querySelector('#panel')!.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});
