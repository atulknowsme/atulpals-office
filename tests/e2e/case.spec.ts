import { expect, test, type Page } from '@playwright/test';
import { blockStorage, keepMoving, open, openFile, pick, roomReady, solve, start, watchErrors } from './helpers.ts';

const panel = (page: Page) => page.locator('#panel');
const putDown = (page: Page) => page.keyboard.press('Escape');

for (const [name, viewport] of [['desktop', { width: 1440, height: 810 }], ['phone', { width: 390, height: 780 }]] as const)
  test(`the whole case, clicking objects only, ${name}`, async ({ page }) => {
    test.slow(); await keepMoving(page); const errors = watchErrors(page); await page.setViewportSize(viewport);
    await start(page); await roomReady(page); await solve(page, pick);
    expect(errors).toEqual([]);
  });

test('the whole case, with a keyboard only', async ({ page }) => { test.slow();
  await page.goto('/'); await roomReady(page); await page.locator('#start').focus(); await page.keyboard.press('Enter'); await solve(page, open);
});

test.describe('for a visitor who prefers less motion', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('the case finishes', async ({ page }) => { await start(page); await roomReady(page); await solve(page, open); });
});

test('the case finishes when the browser saves nothing', async ({ page }) => { await blockStorage(page); await start(page); await solve(page, open); });

test('a second wrong try gives a hint: board, computer and safe', async ({ page }) => {
  await start(page); await open(page, 'board'); const msg = page.locator('#msg');
  await page.locator('#l0').click(); await page.locator('#r1').click(); await expect(msg).toHaveText('The string snaps. Wrong method.');
  await page.locator('#r2').click(); await expect(msg).toContainText('Try “A tool that checks real pages'); await putDown(page);
  await open(page, 'safe'); await expect(panel(page)).toContainText('No power'); await putDown(page);
  await open(page, 'computer'); const pw = page.locator('#pw'), hint = page.locator('#pmsg');
  await pw.fill('cat'); await pw.press('Enter'); await expect(hint).toHaveText('That is not it.');
  await pw.fill('dog'); await pw.press('Enter'); await expect(hint).toContainText('read the collar of the witness');
  await pw.fill('पिक्सेल'); await pw.press('Enter'); await expect(page.locator('#w-how')).toBeVisible(); await putDown(page); await putDown(page);
  await expect(page.locator('#pc')).not.toHaveClass(/on/); await open(page, 'safe');
  await expect(page.locator('#k1')).toBeVisible(); await page.keyboard.type('1111'); await expect(msg).toHaveText('Nothing. The safe stays shut.');
  await page.keyboard.type('2222'); await expect(msg).toContainText('The ultraviolet lamp shows the order');
});

test('a sealed box offers both ways in; a project types itself once', async ({ page }) => {
  await keepMoving(page); await start(page); await roomReady(page); await pick(page, 'p0');
  await expect(page.getByRole('button', { name: 'Solve it on the board' })).toBeVisible();
  await page.getByRole('button', { name: 'Break the seal' }).click();
  const sheet = page.locator('#sheet'); await expect(sheet).toContainText('The design named one shade of green');
  await expect(sheet.locator('i:not(.t)').first()).toBeAttached(); await sheet.click(); await expect(sheet.locator('i:not(.t)')).toHaveCount(0);
  await expect(sheet.getByRole('link', { name: 'A page to share' })).toHaveAttribute('href', '/projects/designlatch/');
  await putDown(page); await page.getByRole('button', { name: /DesignLatch/ }).click(); await expect(sheet).toContainText('The design named'); await expect(sheet.locator('i')).toHaveCount(0);
  await putDown(page); await putDown(page); await openFile(page, 2); await page.keyboard.press('ArrowRight'); await expect(sheet.locator('h2')).toHaveText('DesignLatch');
  await page.keyboard.press('ArrowRight'); await expect(sheet.locator('h2')).toHaveText('This Office'); // the sealed one is skipped
});

/** Waits for the room first: while it settles in, a slow computer can stall for seconds. */
async function logIn(page: Page) { await start(page); await roomReady(page); await open(page, 'computer'); await page.locator('#pw').fill('PIXEL'); await page.locator('#pw').press('Enter'); await expect(page.locator('#w-how')).toBeVisible(); await putDown(page); }

test('Bug Sweeper is played with the keyboard', async ({ page }) => {
  await logIn(page); await page.locator('#i-sweep').press('Enter'); const cell = page.locator('#sweep button[tabindex="0"]');
  await expect(page.locator('#sMsg')).toContainText("Today's board"); await expect(cell).toBeFocused();
  const was = await cell.getAttribute('data-c'); await page.keyboard.press('ArrowRight'); expect(await cell.getAttribute('data-c')).toBe(String(+was! + 1));
  const closed = page.locator('#sweep button:not(.o)').first(); await closed.focus(); await closed.click(); // opens or explodes, but always answers
  await expect(page.locator('#sweep')).toBeVisible();
});

test('Cable Run is played with the keyboard, and pauses behind another window', async ({ page }) => {
  await logIn(page); await page.locator('#i-snake').press('Enter'); await page.locator('#snake').click(); await page.keyboard.press('ArrowUp');
  await expect(page.locator('#cMsg')).toContainText('Collect packets'); await expect(page.locator('#cMsg')).toContainText('Unplugged at');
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

test('every new case has a new safe code, and leaving midway keeps it', async ({ page }) => {
  const code = async () => { await open(page, 'books'); await expect(panel(page)).toHaveClass(/on/); for (const i of [0, 1, 2, 3]) await page.locator(`#b${i}`).press('Enter'); const d = await page.locator('.spines button big:last-child').allInnerTexts(); await putDown(page); return d.join(''); };
  await start(page); const first = await code(); await page.reload(); await page.locator('body.ready').waitFor(); await page.locator('#start').click(); expect(await code()).toBe(first);
  const others = new Set<string>(); for (let i = 0; i < 3; i++) { await page.evaluate(() => localStorage.clear()); await page.reload(); await page.locator('body.ready').waitFor(); await page.locator('#start').click(); others.add(await code()); } expect([...others].some(c => c !== first)).toBe(true);
});
