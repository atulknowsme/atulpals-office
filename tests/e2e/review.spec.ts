import { expect, test, type Page } from '@playwright/test';
import { fakeTurnstile, open, start } from './helpers.ts';

/* Faults found in review. Each of these failed before it was fixed. */
const seed = (page: Page, s: object) => page.addInitScript(s => { if (!localStorage.getItem('atul-office-1')) localStorage.setItem('atul-office-1', JSON.stringify(s)); }, s);
const write = async (page: Page, text = 'Hello') => { await page.locator('#ltext').fill(text); await page.locator('#lfrom').fill('Asha'); await page.locator('#lemail').fill('asha@example.com'); };
const seal = (page: Page) => page.locator('[data-letter=send]').click();
const inside = (page: Page, root: string) => page.evaluate(r => !!document.activeElement?.closest(r), root);

test('the board counts even when the visitor leaves right after the last match', async ({ page }) => {
  await seed(page, { pinned: [0, 1], open: [0, 1] }); await start(page); await open(page, 'board'); await expect(page.locator('#panel')).toHaveClass(/on/);
  await page.locator('#l2').click(); await page.locator('#r2').click(); await page.keyboard.press('Escape'); await expect(page.locator('#count')).toHaveText('1 of 7');
});
test('a saved game that lost the board clue gets it back', async ({ page }) => { await seed(page, { pinned: [0, 1, 2], open: [0, 1, 2] }); await start(page); await expect(page.locator('#count')).toHaveText('1 of 7'); });

test('a retry keeps its id, and an edited letter gets a new one, even after a reload', async ({ page }) => {
  await fakeTurnstile(page); const ids: string[] = []; await page.route('**/api/letter', r => { ids.push(r.request().postDataJSON().id); return r.fulfill({ status: 502, json: {} }); });
  const again = async () => { await seal(page); await expect(page.getByRole('heading', { name: 'The post is slow today.' })).toBeVisible(); };
  await start(page); await open(page, 'letter'); await write(page); await again();
  await page.getByRole('button', { name: 'Back to the letter' }).click(); await expect(page.locator('#ltext')).toBeVisible(); await again(); expect(ids[1]).toBe(ids[0]);
  await page.reload(); await page.locator('body.ready').waitFor(); await page.locator('#start').click(); await open(page, 'letter'); await again(); expect(ids[2]).toBe(ids[0]);
  await page.reload(); await page.locator('body.ready').waitFor(); await page.locator('#start').click(); await open(page, 'letter'); await page.locator('#ltext').fill('Changed'); await again(); expect(ids[3]).not.toBe(ids[0]);
});

for (const [name, script] of [
  ['the newest robot-check token is sent', 'o.callback("old"); setTimeout(() => o.callback("fresh"), 50);'],
  ['a robot check that recovers from an error still sends', 'o["error-callback"](); setTimeout(() => o.callback("fresh"), 900);'],
  ['an expired token is not sent', 'o.callback("old"); o["expired-callback"]?.(); setTimeout(() => o.callback("fresh"), 900);']
] as const) test(name, async ({ page }) => {
  await page.route('https://challenges.cloudflare.com/**', r => r.fulfill({ contentType: 'text/javascript', body: `window.turnstile = { render: (el, o) => { setTimeout(() => { ${script} }, 10); return "w"; }, remove() {} };` }));
  let token = ''; await page.route('**/api/letter', r => { token = r.request().postDataJSON().token; return r.fulfill({ json: { ok: true } }); });
  await start(page); await open(page, 'letter'); await write(page); await page.waitForTimeout(200); await seal(page); await expect(page.getByRole('heading', { name: 'Your letter is on its way.' })).toBeVisible(); expect(token).toBe('fresh');
});

test('Tab stays inside the computer and the project page, and Escape always works', async ({ page }) => {
  await seed(page, { got: ['computer'] }); await start(page); await open(page, 'computer'); await page.locator('#i-how').press('Enter');
  for (let i = 0; i < 14; i++) { await page.keyboard.press('Tab'); expect(await inside(page, '#pc') || await inside(page, 'body:not(:has(:focus))') || await page.evaluate(() => document.activeElement === document.body)).toBe(true); }
  await page.locator('#wins [data-win=how]').focus(); await page.keyboard.press('Enter'); await expect(page.locator('#w-how')).toBeHidden(); await expect(page.locator('#wins [data-win=how]')).toBeFocused();
  await page.evaluate(() => (document.activeElement as HTMLElement).blur()); await page.keyboard.press('Escape'); await expect(page.locator('#pc')).not.toHaveClass(/on/); await expect(page.locator('#go-computer')).toBeFocused();
  await open(page, 'shelf'); await page.locator('#panel [data-p="3"]').click(); await expect(page.locator('#paper')).toHaveClass(/on/); await page.keyboard.press('Enter');
  for (let i = 0; i < 9; i++) { await page.keyboard.press('Tab'); expect(await inside(page, '#paper') || await page.evaluate(() => document.activeElement === document.body)).toBe(true); }
});

/** Waits for the slide itself: on a slow computer it takes longer than its set time. */
const slidIn = (page: Page) => page.locator('#panel').evaluate(async e => { await Promise.allSettled(e.getAnimations().map(a => a.finished)); });
test('selecting text by dragging past the edge does not close the letter', async ({ page }) => {
  await fakeTurnstile(page); await start(page); await open(page, 'letter'); await write(page); await slidIn(page); const t = (await page.locator('#ltext').boundingBox())!;
  const edge = await page.evaluate(() => { for (let x = 0; x < innerWidth; x += 4) for (let y = 0; y < innerHeight; y += 20) if (document.elementFromPoint(x, y)?.id === 'panel') return [x, y] as const; return null; }); expect(edge).not.toBeNull();
  await page.mouse.move(t.x + 60, t.y + 20); await page.mouse.down(); await page.mouse.move(edge![0], edge![1], { steps: 4 }); await page.mouse.up(); expect(await page.evaluate(() => document.activeElement?.id)).toBe('ltext'); await page.waitForTimeout(100); await expect(page.locator('#panel')).toHaveClass(/on/);
});

test('a visitor who has walked away is told how the letter went', async ({ page }) => {
  await fakeTurnstile(page); await page.route('**/api/letter', async r => { await new Promise(f => setTimeout(f, 600)); await r.fulfill({ status: 502, json: {} }); });
  await start(page); await open(page, 'letter'); await write(page); await seal(page); await page.keyboard.press('Escape'); await expect(page.locator('#say')).toContainText('Your letter was not sent');
});

test('without 3D, starting does not talk about things that glint', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await page.goto('/'); await page.locator('body.flat').waitFor(); await page.locator('#start').click(); await expect(page.locator('#say')).toContainText('The 3D room cannot run here');
});

test('a case solved over days does not show thousands of minutes', async ({ page }) => {
  await seed(page, { got: ['phone', 'board', 'books', 'lamp', 'computer', 'cat', 'safe'], pinned: [0, 1, 2], started: 1, finished: 2 * 864e5 }); await start(page); await open(page, 'safe');
  await expect(page.locator('.tally')).toHaveText('7 of 7 pages');
});

test('an opened panel takes the keyboard focus, so the next key acts on it', async ({ page }) => {
  await start(page); await open(page, 'board'); await expect(page.locator('#panel')).toHaveClass(/on/); await expect(page.locator('#panel')).toBeFocused();
  await page.keyboard.press('Tab'); expect(await inside(page, '#panel')).toBe(true);
});
