import type { Page } from '@playwright/test';

/** Stands in for Cloudflare's robot check, so tests need no network. */
export const fakeTurnstile = (page: Page) => page.route('https://challenges.cloudflare.com/**', r => r.fulfill({ contentType: 'text/javascript', body: 'window.turnstile = { render: (el, o) => { setTimeout(() => o.callback("tok"), 20); return "w"; }, reset: () => {}, remove: () => {} };' }));
export const blockStorage = (page: Page) => page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));

/** Opens something through the list that keyboards use. */
export async function open(page: Page, key: string) { await page.keyboard.press('Tab'); await page.locator(`#go-${key}`).focus(); await page.keyboard.press('Enter'); }
export async function start(page: Page, path = '/') { await page.goto(path); await page.locator('body.ready').waitFor(); await page.locator('#start').click(); }

type Handle = { whereIs(k: string): [number, number] | null };
export const roomReady = (page: Page) => page.waitForFunction(() => 'office' in window, null, { timeout: 30_000 });
export function watchErrors(page: Page): string[] { const out: string[] = []; page.on('pageerror', e => out.push(String(e))); page.on('console', m => { if (m.type() === 'error') out.push(m.text()); }); return out; }

/** Where an object is on the screen, once the camera has stopped moving. */
async function settled(page: Page, k: string): Promise<[number, number]> {
  let was: [number, number] = [NaN, NaN];
  for (let i = 0; i < 80; i++) {
    const at = await page.evaluate(k => (window as unknown as { office: Handle }).office.whereIs(k), k); if (!at) throw new Error('no such object: ' + k);
    if (Math.hypot(at[0] - was[0], at[1] - was[1]) < .6) return at;
    was = at; await page.waitForTimeout(90);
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
