import { expect, type Page } from '@playwright/test';
import { content } from '../../src/content/index.ts';
import type { Lang } from '../../src/i18n.ts';
import en from '../../src/locales/en.json' with { type: 'json' };
import hi from '../../src/locales/hi.json' with { type: 'json' };

/** Stands in for Cloudflare's robot check, so tests need no network. */
export const fakeTurnstile = (page: Page) => page.route('https://challenges.cloudflare.com/**', r => r.fulfill({ contentType: 'text/javascript', body: 'window.turnstile = { render: (el, o) => { setTimeout(() => o.callback("tok"), 20); return "w"; }, reset: () => {}, remove: () => {} };' }));
export const blockStorage = (page: Page) => page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));

/** Opens something through the list that keyboards use. */
export async function open(page: Page, key: string) { await page.keyboard.press('Tab'); await page.locator(`#go-${key}`).focus(); await page.keyboard.press('Enter'); }
export async function start(page: Page, path = '/') { await page.goto(path); await page.locator('body.ready').waitFor(); await page.locator('#start').click(); }

type Handle = { whereIs(k: string): [number, number] | null };
/** For tests about the room itself: a chosen level keeps it moving, however slow the computer. */
export const keepMoving = (page: Page) => page.addInitScript(() => { if (!localStorage.getItem('atul-office-1')) localStorage.setItem('atul-office-1', JSON.stringify({ settings: { graphics: 'low' } })); });
export const roomReady = (page: Page) => page.waitForFunction(() => 'office' in window, null, { timeout: 90_000 });
export function watchErrors(page: Page): string[] { const out: string[] = []; page.on('pageerror', e => out.push(String(e))); page.on('console', m => { if (m.type() === 'error') out.push(m.text()); }); return out; }

/** Where an object is on the screen, once the camera has stopped moving. */
async function settled(page: Page, k: string): Promise<[number, number]> {
  let was: [number, number] = [NaN, NaN];
  for (let i = 0; i < 80; i++) {
    const at = await page.evaluate(k => (window as unknown as { office: Handle }).office.whereIs(k), k); if (!at) throw new Error('no such object: ' + k);
    if (Math.hypot(at[0] - was[0], at[1] - was[1]) < .6) return at;
    was = at; await page.waitForTimeout(90);
    // Two readings of the same picture prove nothing: on a slow computer one picture can take a second
    await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  }
  return was;
}
/** Finds an object by looking around the room, as a visitor would, then clicks it. */
export async function pick(page: Page, k: string, click = true) {
  const { width, height } = page.viewportSize()!;
  for (let i = 0; i < 12; i++) {
    const [x, y] = await settled(page, k);
    if (x > 24 && x < width - 24) {
      await page.mouse.move(x, y); const [x2, y2] = await settled(page, k); await page.mouse.move(x2, y2);
      if (click) await page.mouse.click(x2, y2);
      return;
    }
    const mid = width / 2, by = (x > width / 2 ? -1 : 1) * Math.min(width * .4, Math.abs(x - mid));
    await page.mouse.move(mid, height * .93); await page.mouse.down(); await page.mouse.move(mid + by, height * .93, { steps: 5 }); await page.mouse.up();
  }
  throw new Error('could not reach ' + k);
}

/** Opens a project whose box may still be sealed. */
export async function openFile(page: Page, i: number) { await open(page, 'shelf'); await page.locator(`#panel [data-p="${i}"]`).click(); const force = page.locator('[data-force]'), paper = page.locator('#paper.on'); await expect(force.or(paper)).toBeVisible(); if (await force.isVisible()) await force.click(); await expect(page.locator('#paper')).toHaveClass(/on/); }

type Reach = (page: Page, k: string) => Promise<void>;
const panel = (page: Page) => page.locator('#panel');
const putDown = (page: Page) => page.keyboard.press('Escape');
const count = (page: Page) => page.locator('#count');

const settle = (page: Page) => expect(page.locator('#panel')).not.toHaveClass(/on/);

/** Plays the whole case. `reach` is how this visitor gets to an object. */
export async function solve(page: Page, go: Reach, lang: Lang = 'en') {
  const L = { en, hi }[lang], C = content[lang], n = (i: number) => L.header.count.replace('{{n}}', String(i));
  const reach: Reach = async (page, k) => { await settle(page); await go(page, k); await expect(page.locator(k === 'computer' ? '#pc' : '#panel')).toHaveClass(/on/); };
  await reach(page, 'phone'); await expect(panel(page)).toContainText(L.phone.title); await expect(count(page)).toHaveText(n(1)); await putDown(page);
  for (const i of [0, 1, 2]) {
    await reach(page, 'board'); await page.locator(`#l${i}`).press('Enter'); await page.locator(`#r${i}`).press('Enter');
    await expect(page.locator('#paper')).toHaveClass(/on/); await putDown(page);
    await expect(panel(page)).toHaveClass(/on/); await expect(panel(page)).toContainText(L.board.title); if (i === 2) await expect(count(page)).toHaveText(n(2)); await putDown(page);
  }
  await reach(page, 'books'); for (const i of [0, 1, 2, 3]) await page.locator(`#b${i}`).press('Enter'); await expect(count(page)).toHaveText(n(3));
  const digit = Object.fromEntries(await page.locator('.spines button').evaluateAll(all => all.map(b => [b.firstElementChild!.textContent!, b.lastElementChild!.textContent!]))); await putDown(page);
  await reach(page, 'lamp'); const code = (await page.locator('.shapes').innerText()).trim().split(/\s+/).map(s => digit[s]).join(''); expect(code).toMatch(/^[1-9]{4}$/); await expect(count(page)).toHaveText(n(4)); await putDown(page);
  await reach(page, 'cat'); await expect(panel(page)).toContainText('PIXEL'); await expect(count(page)).toHaveText(n(5)); await putDown(page);
  await reach(page, 'computer'); await page.locator('#pw').fill(lang === 'hi' ? 'पिक्सेल' : 'pixel'); await page.locator('#pw').press('Enter');
  await expect(page.locator('#w-how')).toContainText(C.how[0]![0]); await expect(count(page)).toHaveText(n(6));
  await putDown(page); await putDown(page); await expect(page.locator('#pc')).not.toHaveClass(/on/);
  await reach(page, 'safe'); for (const d of code) await page.keyboard.press(d);
  await expect(page.getByRole('heading', { name: L.ending.title })).toBeVisible(); await expect(count(page)).toHaveText(n(7));
}
