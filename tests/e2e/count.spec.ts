import { expect, test, type Page } from '@playwright/test';
import { fakeTurnstile, open, solve, start, watchErrors } from './helpers.ts';

type Sent = { event: string; value: number; [k: string]: unknown };
/** Keeps a copy of every count. They still go to the server. */
const listen = (page: Page) => page.addInitScript(() => { const w = window as unknown as { sent: string[] }; w.sent = []; const real = navigator.sendBeacon.bind(navigator); navigator.sendBeacon = (url, body) => { w.sent.push(String(body)); return real(url, body); }; });
const sent = async (page: Page): Promise<Sent[]> => (await page.evaluate(() => (window as unknown as { sent: string[] }).sent)).map(s => JSON.parse(s));
const names = async (page: Page) => (await sent(page)).map(s => `${s.event} ${s.value}`);

test('playing the case is counted, and nothing about the visitor is sent', async ({ page }) => {
  test.slow(); await listen(page); await start(page); expect(await names(page)).toEqual(['visit 0']);
  await solve(page, open); const all = await names(page);
  expect(all.filter(n => n.startsWith('clue')).sort()).toEqual([1, 2, 3, 4, 5, 6, 7].map(n => 'clue ' + n)); expect(all.filter(n => n.startsWith('case-closed'))).toHaveLength(1);
  for (const s of await sent(page)) expect(Object.keys(s)).toEqual(['event', 'value', 'lang', 'level', 'device']);
  await page.goto('about:blank'); await page.goto('/'); await page.locator('body.ready').waitFor(); expect(await names(page)).toEqual(['visit 1']);
  await page.reload(); await page.locator('body.ready').waitFor(); expect(await names(page)).toEqual([]);
});
test('projects, letters, the résumé and time are counted', async ({ page }) => {
  await listen(page); await fakeTurnstile(page); await page.route('**/api/letter', r => r.fulfill({ json: { ok: true } })); await start(page);
  await open(page, 'shelf'); await page.locator('#panel [data-p="3"]').click(); await expect(page.locator('#paper')).toHaveClass(/on/); expect(await names(page)).toContain('project 4'); await page.keyboard.press('Escape');
  await expect(page.locator('#paper')).not.toHaveClass(/on/); await open(page, 'letter'); await page.locator('#ltext').fill('Hello'); await page.locator('#lfrom').fill('Asha'); await page.locator('#lemail').fill('asha@example.com'); await page.locator('[data-letter=send]').click();
  await expect(page.getByRole('heading', { name: 'Your letter is on its way.' })).toBeVisible(); expect(await names(page)).toContain('letter-sent 0'); await page.keyboard.press('Escape');
  await page.evaluate(() => document.addEventListener('click', e => { if ((e.target as Element).closest('a')) e.preventDefault(); })); await page.locator('header a[href$="resume/"]').click(); expect(await names(page)).toContain('resume 0');
  await page.waitForTimeout(1100); await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  const time = (await sent(page)).filter(s => s.event === 'seconds'); expect(time).toHaveLength(1); expect(time[0]!.value).toBeGreaterThan(0); expect(JSON.stringify(await sent(page))).not.toMatch(/Hello|Asha|asha@/);
});
test('games are counted', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('atul-office-1', JSON.stringify({ got: ['computer'] }))); await listen(page); await start(page); await open(page, 'computer');
  await page.locator('#i-sweep').press('Enter'); await page.locator('#i-snake').press('Enter'); expect((await names(page)).filter(n => n.startsWith('game'))).toEqual(['game 1', 'game 2']);
});
test('the office works when counting is blocked', async ({ page }) => {
  const errors = watchErrors(page); await page.addInitScript(() => { navigator.sendBeacon = () => { throw new Error('blocked'); }; }); await start(page); await open(page, 'phone');
  await expect(page.locator('#count')).toHaveText('1 of 7'); expect(errors).toEqual([]);
});
test('the server accepts what the page sends', async ({ page }) => {
  const answer = page.waitForResponse('**/api/count'); await page.goto('/'); expect((await answer).status()).toBe(204);
});
