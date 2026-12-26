import { expect, test, type Page } from '@playwright/test';
import { open, start } from './helpers.ts';

/** Parts of the computer that a visitor cannot see or scroll to. */
const cutOff = (page: Page, root: string) => page.evaluate(root => {
  const box = document.querySelector(root)!, s = document.querySelector('#desk')!.getBoundingClientRect(), scrolls = box.querySelector('.in') as HTMLElement | null, r = box.getBoundingClientRect(), out: string[] = [];
  if (r.left < s.left - 1 || r.right > s.right + 1 || r.top < s.top - 1 || r.bottom > s.bottom + 1) out.push(`${root} ${[r.left, r.top, r.right, r.bottom].map(Math.round)}`);
  for (const e of box.querySelectorAll('button,input,label,p,canvas,.bar')) { const q = e.getBoundingClientRect(); if (q.width && (q.left < s.left - 1 || q.right > s.right + 1)) out.push(`${e.tagName} ${e.textContent!.slice(0, 20)}`); }
  if (scrolls && scrolls.scrollWidth > scrolls.clientWidth + 1) out.push('scrolls sideways'); return out;
}, root);

for (const [name, width, height] of [['a small phone', 320, 568], ['a phone', 390, 664], ['a phone on its side', 740, 320]] as const) test.describe(name, () => {
  test.use({ viewport: { width, height }, isMobile: true, hasTouch: true });
  for (const path of ['/', '/hi/']) test(`the computer fits, ${path}`, async ({ page }) => {
    await start(page, path); await open(page, 'computer'); await expect(page.locator('#lf')).toBeVisible(); expect(await cutOff(page, '#lf')).toEqual([]);
    expect(await page.locator('#lf .in').evaluate(e => e.scrollHeight - e.clientHeight), 'nothing to scroll to').toBeLessThanOrEqual(1);
    await page.locator('#pw').fill('pixel'); await page.locator('#pw').press('Enter'); await expect(page.locator('#i-how')).toBeVisible();
    for (const b of await page.locator('#task button').all()) expect((await b.boundingBox())!.height).toBeLessThan(44); // on one line
    for (const k of ['how', 'file', 'sweep', 'snake', 'set']) { await page.locator('#i-' + k).press('Enter'); await expect(page.locator('.win.top')).toBeVisible(); expect(await cutOff(page, '.win.top'), k).toEqual([]); await page.keyboard.press('Escape'); await expect(page.locator('.win')).toHaveCount(0); }
  });
});
test.describe('with the keyboard open', () => {
  test.use({ viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true });
  test('the whole login stays above the keyboard', async ({ page }) => { await start(page); await open(page, 'computer'); const b = (await page.locator('#lf').boundingBox())!; expect(b.y + b.height).toBeLessThan(664 * .55); });
});
