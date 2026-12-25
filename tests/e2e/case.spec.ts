import { expect, test, type Page } from '@playwright/test';
import { blockStorage, open, pick, roomReady, start, watchErrors } from './helpers.ts';

type Reach = (page: Page, k: string) => Promise<void>;
const panel = (page: Page) => page.locator('#panel');
const putDown = (page: Page) => page.keyboard.press('Escape');
const count = (page: Page) => page.locator('#count');

const settle = (page: Page) => expect(page.locator('#panel')).not.toHaveClass(/on/);

/** Plays the whole case. `reach` is how this visitor gets to an object. */
async function solve(page: Page, go: Reach) {
  const reach: Reach = async (page, k) => { await settle(page); await go(page, k); await expect(page.locator(k === 'computer' ? '#pc' : '#panel')).toHaveClass(/on/); };
  await reach(page, 'phone'); await expect(panel(page)).toContainText("I changed the safe again"); await expect(count(page)).toHaveText('1 of 7'); await putDown(page);
  for (const i of [0, 1, 2]) {
    await reach(page, 'board'); await page.locator(`#l${i}`).press('Enter'); await page.locator(`#r${i}`).press('Enter');
    await expect(page.locator('#paper')).toHaveClass(/on/); await putDown(page);
    await expect(panel(page)).toHaveClass(/on/); await expect(panel(page)).toContainText('Three problems'); if (i === 2) await expect(count(page)).toHaveText('2 of 7'); await putDown(page);
  }
  await reach(page, 'books'); for (const i of [0, 1, 2]) await page.locator(`#b${i}`).press('Enter'); await expect(count(page)).toHaveText('3 of 7'); await putDown(page);
  await reach(page, 'lamp'); await expect(panel(page)).toContainText('■ ▲ ●'); await expect(count(page)).toHaveText('4 of 7'); await putDown(page);
  await reach(page, 'cat'); await expect(panel(page)).toContainText('PIXEL'); await expect(count(page)).toHaveText('5 of 7'); await putDown(page);
  await reach(page, 'computer'); await page.locator('#pw').fill('pixel'); await page.locator('#pw').press('Enter');
  await expect(page.locator('#w-how')).toContainText("Measure, don't eyeball"); await expect(count(page)).toHaveText('6 of 7');
  await putDown(page); await putDown(page); await expect(page.locator('#pc')).not.toHaveClass(/on/);
  await reach(page, 'safe'); for (const d of '274') await page.keyboard.press(d);
  await expect(page.getByRole('heading', { name: "What's next" })).toBeVisible(); await expect(count(page)).toHaveText('7 of 7');
}

for (const [name, viewport] of [['desktop', { width: 1440, height: 810 }], ['phone', { width: 390, height: 780 }]] as const)
  test(`the whole case, clicking objects only, ${name}`, async ({ page }) => {
    test.setTimeout(120_000); const errors = watchErrors(page); await page.setViewportSize(viewport);
    await start(page); await roomReady(page); await solve(page, pick);
    expect(errors).toEqual([]);
  });

test('the whole case, with a keyboard only', async ({ page }) => {
  await page.goto('/'); await roomReady(page); await page.locator('#start').focus(); await page.keyboard.press('Enter'); await solve(page, open);
});

test.describe('for a visitor who prefers less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the case finishes', async ({ page }) => { await start(page); await roomReady(page); await solve(page, open); });
});

test('the case finishes when the browser saves nothing', async ({ page }) => { await blockStorage(page); await start(page); await solve(page, open); });

test('a second wrong try gives a hint: board, computer and safe', async ({ page }) => {
  await start(page); await open(page, 'board'); const msg = page.locator('#msg');
  await page.locator('#l0').click(); await page.locator('#r1').click(); await expect(msg).toHaveText("That string won't hold.");
  await page.locator('#r2').click(); await expect(msg).toContainText('Try “A tool that scores'); await putDown(page);
  await open(page, 'safe'); await expect(panel(page)).toContainText('No power'); await putDown(page);
  await open(page, 'computer'); const pw = page.locator('#pw'), hint = page.locator('#pmsg');
  await pw.fill('cat'); await pw.press('Enter'); await expect(hint).toHaveText('That is not it.');
  await pw.fill('dog'); await pw.press('Enter'); await expect(hint).toContainText('read the collar');
  await pw.fill('पिक्सेल'); await pw.press('Enter'); await expect(page.locator('#w-how')).toBeVisible(); await putDown(page); await putDown(page);
  await expect(page.locator('#pc')).not.toHaveClass(/on/); await open(page, 'safe');
  await expect(page.locator('#k1')).toBeVisible(); await page.keyboard.type('111'); await expect(msg).toHaveText('The safe stays shut.');
  await page.keyboard.type('222'); await expect(msg).toContainText('The ultraviolet lamp shows the order');
});

test('a sealed box offers both ways in; a project types itself once', async ({ page }) => {
  await start(page); await roomReady(page); await pick(page, 'p0');
  await expect(page.getByRole('button', { name: 'Solve it on the board' })).toBeVisible();
  await page.getByRole('button', { name: 'Break the seal' }).click();
  const sheet = page.locator('#sheet'); await expect(sheet).toContainText('The design says one shade of green');
  await expect(sheet.locator('i:not(.t)').first()).toBeAttached(); await sheet.click(); await expect(sheet.locator('i:not(.t)')).toHaveCount(0);
  await expect(sheet.getByRole('link', { name: 'A page to share' })).toHaveAttribute('href', '/projects/designlatch/');
  await putDown(page); await page.getByRole('button', { name: /DesignLatch/ }).click(); await expect(sheet).toContainText('The design says'); await expect(sheet.locator('i')).toHaveCount(0);
  await page.keyboard.press('ArrowRight'); await expect(sheet.locator('h2')).toHaveText('Bhag Naruto Bhag'); // the two sealed ones are skipped
});

async function logIn(page: Page) { await start(page); await open(page, 'computer'); await page.locator('#pw').fill('PIXEL'); await page.locator('#pw').press('Enter'); await expect(page.locator('#w-how')).toBeVisible(); await putDown(page); }

test('Bug Sweeper is played with the keyboard', async ({ page }) => {
  await logIn(page); await page.locator('#i-sweep').press('Enter'); const cell = page.locator('#sweep button[tabindex="0"]');
  await expect(page.locator('#sMsg')).toContainText("Today's board"); await expect(cell).toBeFocused();
  const was = await cell.getAttribute('data-c'); await page.keyboard.press('ArrowRight'); expect(await cell.getAttribute('data-c')).toBe(String(+was! + 1));
  const closed = page.locator('#sweep button:not(.o)').first(); await closed.focus(); await closed.click(); // opens or explodes, but always answers
  await expect(page.locator('#sweep')).toBeVisible();
});

test('Cable Run is played with the keyboard, and pauses behind another window', async ({ page }) => {
  await logIn(page); await page.locator('#i-snake').press('Enter'); await page.locator('#snake').click(); await page.keyboard.press('ArrowUp');
  await expect(page.locator('#cMsg')).toContainText('Collect packets'); await expect(page.locator('#cMsg')).toContainText('Unplugged at', { timeout: 8000 });
  await page.locator('#cGo').press('Enter'); await expect(page.locator('#cGo')).toHaveText('Pause'); await page.locator('#i-how').press('Enter'); await expect(page.locator('#cMsg')).toHaveText('Paused.');
});

test.describe('by touch', () => {
  test.use({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true });
  test('both games are played', async ({ page }) => {
    await logIn(page); await page.locator('#i-sweep').tap(); await expect(page.locator('#sweep')).toBeVisible(); await page.locator('#sFlag').tap();
    const c = page.locator('#sweep button:not(.o)').first(); await c.tap(); await expect(page.locator('#sLeft')).toHaveText('Bugs left: 9');
    await page.locator('#w-sweep [data-x]').tap(); await page.locator('#i-snake').tap(); await page.getByRole('button', { name: 'Up', exact: true }).tap(); await expect(page.locator('#cMsg')).toContainText(/Collect packets|Unplugged/);
  });
});

test('a return visit goes straight to the computer', async ({ page }) => {
  await logIn(page); await page.goto('/'); await expect(page.locator('#start')).toHaveText('Continue the case (1 of 7)');
  await page.getByRole('button', { name: 'Straight to the computer' }).click(); await expect(page.locator('#i-sweep')).toBeVisible();
});

test('starting over asks first, then clears the case but keeps the settings', async ({ page }) => {
  await page.addInitScript(() => { if (!localStorage.getItem('atul-office-1')) localStorage.setItem('atul-office-1', JSON.stringify({ settings: { graphics: 'low' } })); });
  await logIn(page); await page.locator('#i-set').press('Enter'); await page.getByRole('button', { name: 'Start over' }).click();
  await page.getByRole('button', { name: 'Really clear everything?' }).click(); await expect(page.locator('#start')).toHaveText('Search the office');
  await expect(page.locator('html')).toHaveAttribute('data-level', 'low');
});
