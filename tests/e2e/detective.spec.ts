import { expect, test, type Page } from '@playwright/test';
import { keepMoving, open, pick, roomReady, start } from './helpers.ts';

/** Which recording is playing. The sound itself is real. */
const watchCall = (page: Page) => page.addInitScript(() => { const real = window.Audio; Object.assign(window, { calls: [] as HTMLAudioElement[] }); window.Audio = class extends real { constructor(src?: string) { super(src); (window as unknown as { calls: HTMLAudioElement[] }).calls.push(this); } }; });
const call = (page: Page) => page.evaluate(() => { const all = (window as unknown as { calls: HTMLAudioElement[] }).calls, a = all.at(-1); return { calls: all.length, file: a && new URL(a.src).pathname, playing: !!a && !a.paused, at: a?.currentTime ?? 0, long: a?.duration ?? 0 }; });

for (const lang of ['en', 'hi']) test(`the phone speaks (${lang}), shows no words, and falls silent when put down`, async ({ page }) => {
  await watchCall(page); await start(page, lang === 'hi' ? '/hi/' : '/'); await open(page, 'phone'); await expect(page.locator('#call')).toHaveClass('talking'); await expect.poll(async () => (await call(page)).at).toBeGreaterThan(.5);
  const c = await call(page); expect(c.file).toBe(`/sound/call-${lang}.mp3`); expect(c.playing).toBe(true); expect(c.long).toBeGreaterThan(15); expect(c.long).toBeLessThan(60);
  await expect(page.locator('#words')).toBeHidden(); await expect(page.locator('#body button')).toHaveCount(1); // only "Listen again"
  await page.locator('[data-call=again]').click(); await expect.poll(async () => (await call(page)).calls).toBe(2); await expect(page.locator('#call')).toHaveClass('talking'); await page.keyboard.press('Escape'); await expect.poll(async () => (await call(page)).playing).toBe(false);
});
test('when the recording cannot be played, the words appear by themselves', async ({ page }) => {
  await page.route('**/sound/*', r => r.abort()); await start(page); await open(page, 'phone'); await expect(page.locator('#words')).toBeVisible(); await expect(page.locator('#words')).toContainText('the office of Atul Pal, software developer'); await expect(page.locator('#words')).toContainText('The wall gives the order.');
  await page.unroute('**/sound/*'); await page.locator('[data-call=again]').click(); await expect(page.locator('#words')).toBeHidden();
});

type Handle = { office: { whereIs(k: string): [number, number] } };
const apart = (page: Page) => page.evaluate(() => { const { office: o } = window as unknown as Handle, a = o.whereIs('phone'), b = o.whereIs('books'); return Math.hypot(a[0] - b[0], a[1] - b[1]); });
test('the wheel and the keys look closer, up to a limit, and objects can still be picked', async ({ page }) => {
  await keepMoving(page); await start(page); await roomReady(page); await page.mouse.move(720, 400); await page.waitForTimeout(1500); const far = await apart(page);
  for (let i = 0; i < 20; i++) await page.mouse.wheel(0, -300); await expect.poll(async () => (await apart(page)) / far).toBeGreaterThan(2.4); await page.waitForTimeout(800); expect((await apart(page)) / far).toBeLessThan(2.8);
  for (let i = 0; i < 20; i++) await page.keyboard.press('-'); await expect.poll(async () => Math.abs((await apart(page)) / far - 1)).toBeLessThan(.05);
  await page.keyboard.press('+'); await expect.poll(async () => (await apart(page)) / far).toBeGreaterThan(1.15);
  await page.keyboard.press('-'); await page.waitForTimeout(900); const [x, y] = await page.evaluate(() => (window as unknown as Handle).office.whereIs('phone')); await page.mouse.move(x, y); for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -300); await page.waitForTimeout(900);
  await pick(page, 'phone'); await expect(page.locator('#panel')).toHaveClass(/on/); await expect(page.getByRole('heading', { name: 'Someone is on the line' })).toBeVisible();
});
type Glass = HTMLElement & { copy: HTMLElement };
test('the magnifying glass enlarges text, with the point under the mouse in the middle', async ({ page }) => {
  await keepMoving(page); await start(page); await open(page, 'board'); await expect(page.locator('#panel')).toHaveClass(/on/); // Hovering waits until the panel has stopped sliding in
  await page.locator('#body h2').hover({ position: { x: 40, y: 12 } }); const h = (await page.locator('#body h2').boundingBox())!; await expect(page.locator('#lens .glass')).toBeVisible(); await page.waitForTimeout(200);
  const seen = await page.evaluate(() => { const l = document.querySelector<Glass>('#lens')!, r = l.copy.querySelector('#body h2')!.getBoundingClientRect(), g = l.querySelector('.glass')!.getBoundingClientRect(); return { text: l.copy.querySelector('#body h2')!.textContent, width: r.width, x: g.x + g.width / 2 - r.x, y: g.y + g.height / 2 - r.y }; });
  expect(seen.text).toBe('Three crimes, three methods'); expect(seen.width / h.width).toBeCloseTo(1.7, 1); expect(seen.x / 1.7).toBeCloseTo(40, 0); expect(seen.y / 1.7).toBeCloseTo(12, 0);
  // What changes on the page changes in the glass, and clicks still reach the real thing
  await page.locator('#l0').hover(); await page.mouse.down(); await page.mouse.up(); await expect(page.locator('#l0')).toHaveClass(/sel/); await expect.poll(() => page.evaluate(() => document.querySelector<Glass>('#lens')!.copy.querySelector('#l0')!.className)).toContain('sel');
});
test('the glass enlarges the room, lights up over a find, and is put away for typing, the computer and the keyboard', async ({ page }) => {
  await keepMoving(page); await start(page); await roomReady(page); const lens = page.locator('#lens .glass'); await pick(page, 'cat', false); await expect(lens).toBeVisible(); await expect(page.locator('#lens')).toHaveClass(/lit/); await page.waitForTimeout(300);
  expect(await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('#lens canvas')!, d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; return new Set(Array.from({ length: 400 }, (_x, i) => { const p = Math.floor(i * d.length / 1600) * 4; return `${d[p]! >> 4},${d[p + 1]! >> 4},${d[p + 2]! >> 4}`; })).size; })).toBeGreaterThan(8);
  expect(await page.evaluate(() => { const l = document.querySelector<Glass>('#lens')!; return [l.querySelector('.glass > div')!, l.copy].map(e => { const s = getComputedStyle(e); return s.backgroundImage + s.backgroundColor; }); })).toEqual(Array(2).fill('nonergba(0, 0, 0, 0)')); // nothing covers the room
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('#room')!).cursor)).toBe('none');
  await open(page, 'letter'); await expect(lens).toBeHidden(); await expect(page.locator('#panel')).toHaveClass(/on/); await page.waitForTimeout(700); await page.locator('#ltext').hover(); await expect(lens).toBeHidden(); expect(await page.locator('#ltext').evaluate(e => getComputedStyle(e).cursor)).toBe('text');
  await page.locator('#body h2').hover(); await expect(lens).toBeVisible();
});
test('low graphics have a glass too', async ({ page }) => { await keepMoving(page); await start(page); await roomReady(page); await page.mouse.move(700, 400); await page.mouse.move(720, 420); await expect(page.locator('#lens .glass')).toBeVisible(); await expect.poll(() => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>('#lens canvas')!; return c.getContext('2d')!.getImageData(c.width / 2, c.height / 2, 1, 1).data[3]; })).toBe(255); });
test('sitting down at the computer puts the glass away, even if the mouse stays still', async ({ page }) => { await keepMoving(page); await start(page); await roomReady(page); await page.mouse.move(700, 400); await page.mouse.move(720, 420); await expect(page.locator('#lens .glass')).toBeVisible(); await page.evaluate(() => document.querySelector<HTMLElement>('#go-computer')!.click()); await expect(page.locator('#pc')).toHaveClass(/on/); await expect(page.locator('#lens .glass')).toBeHidden(); });
