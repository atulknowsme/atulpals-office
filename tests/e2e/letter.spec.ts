import { expect, test, type Page } from '@playwright/test';
import { blockStorage, fakeTurnstile, open, start } from './helpers.ts';

const fill = async (page: Page) => { await page.locator('#ltext').fill('Hello & <b>welcome</b>'); await page.locator('#lfrom').fill('Asha'); await page.locator('#lemail').fill('asha@example.com'); };
const send = (page: Page) => page.getByRole('button', { name: 'Seal and send' });
test.beforeEach(({ page }) => fakeTurnstile(page));

test('a letter is sent and the draft is cleared', async ({ page }) => {
  let body: Record<string, string> = {};
  await page.route('**/api/letter', r => { body = r.request().postDataJSON(); return r.fulfill({ json: { ok: true } }); });
  await start(page); await open(page, 'letter'); await fill(page); await send(page).click();
  await expect(page.getByRole('heading', { name: 'Your letter is on its way.' })).toBeVisible();
  await expect(page.locator('#body')).toContainText("I'll write back to asha@example.com.");
  expect(body).toMatchObject({ text: 'Hello & <b>welcome</b>', from: 'Asha', email: 'asha@example.com', token: 'tok', website: '' });
  await page.reload(); await page.locator('#start').click(); await open(page, 'letter');
  await expect(page.locator('#ltext')).toHaveValue('');
});

test('when sending fails, the email app and copying are offered and the draft survives a reload', async ({ page }) => {
  await page.route('**/api/letter', r => r.fulfill({ status: 502, json: {} }));
  await start(page); await open(page, 'letter'); await fill(page); await send(page).click();
  await expect(page.getByRole('heading', { name: 'The post is slow today.' })).toBeVisible();
  const href = await page.getByRole('link', { name: 'Open my email app' }).getAttribute('href');
  expect(decodeURIComponent(href!)).toContain('Hello & <b>welcome</b>');
  await expect(page.getByRole('button', { name: 'Copy the letter' })).toBeVisible();
  await page.reload(); await page.locator('#start').click(); await open(page, 'letter');
  await expect(page.locator('#ltext')).toHaveValue('Hello & <b>welcome</b>');
  await expect(page.locator('#lemail')).toHaveValue('asha@example.com');
});

test('when the robot check cannot load, the backup is offered', async ({ page }) => {
  await page.unrouteAll(); await page.route('https://challenges.cloudflare.com/**', r => r.abort());
  await start(page); await open(page, 'letter'); await fill(page); await send(page).click();
  await expect(page.getByRole('heading', { name: 'The post is slow today.' })).toBeVisible();
});

test('pressing send twice sends one letter', async ({ page }) => {
  let n = 0; await page.route('**/api/letter', async r => { n++; await new Promise(f => setTimeout(f, 400)); await r.fulfill({ json: { ok: true } }); });
  await start(page); await open(page, 'letter'); await fill(page); await send(page).dblclick();
  await expect(page.getByRole('heading', { name: 'Your letter is on its way.' })).toBeVisible();
  expect(n).toBe(1);
});

test('missing parts are named, and the field gets the focus', async ({ page }) => {
  await start(page); await open(page, 'letter'); await send(page).click();
  await expect(page.locator('#msg')).toHaveText('The page is still empty. Write a line or two first.');
  await page.locator('#ltext').fill('Hi'); await page.locator('#lfrom').fill('Asha'); await send(page).click();
  await expect(page.locator('#msg')).toHaveText('Add your email, so I can write back.');
  await expect(page.locator('#lemail')).toBeFocused();
});

test('a letter still sends when browser storage is blocked', async ({ page }) => {
  await blockStorage(page); await page.route('**/api/letter', r => r.fulfill({ json: { ok: true } }));
  await start(page); await open(page, 'letter'); await fill(page); await send(page).click();
  await expect(page.getByRole('heading', { name: 'Your letter is on its way.' })).toBeVisible();
});

test('the letter works on the Hindi page', async ({ page }) => {
  await start(page, '/hi/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  await open(page, 'letter'); await page.locator('[data-letter=send]').click();
  await expect(page.locator('#msg')).not.toBeEmpty();
});
test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 780 } });
  test('every name fits on its stamp', async ({ page }) => {
    await fakeTurnstile(page); await start(page); await open(page, 'letter'); await expect(page.locator('#panel .stamps li')).toHaveCount(4);
    const tight = await page.locator('#panel .stamps a').evaluateAll(all => all.flatMap(a => [...a.querySelectorAll('b,span')].filter(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width > a.getBoundingClientRect().width - 20; }).map(e => e.textContent)));
    expect(tight).toEqual([]);
  });
});
