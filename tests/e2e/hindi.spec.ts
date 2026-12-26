import { expect, test, type Page } from '@playwright/test';
import { content } from '../../src/content/index.ts';
import { keepMoving, open, pick, roomReady, solve, start, watchErrors } from './helpers.ts';

for (const [name, viewport] of [['desktop', { width: 1440, height: 810 }], ['phone', { width: 390, height: 780 }]] as const)
  test(`the whole case in Hindi, ${name}`, async ({ page }) => {
    test.slow(); await keepMoving(page); const errors = watchErrors(page); await page.setViewportSize(viewport); await start(page, '/hi/'); await roomReady(page); await solve(page, pick, 'hi'); expect(errors).toEqual([]);
  });

const c = content.en;
/** Names and technologies that stay in Latin letters. */
const KEEP = [...c.projects.flatMap(p => [p.name, p.tools, p.link?.[0] ?? '']), ...c.books.map(b => b.skills), ...c.certificates.flatMap(([a, b]) => [a, b]), ...c.social.flatMap(s => [s.name, s.handle]), c.email, 'Credence Analytics', 'Module Federation', 'Redux Toolkit', 'PALTRONIC', 'English', 'AI', 'MCP', 'React', 'Vue', 'NeetCode', 'GitHub', 'Chrome', 'SaaS', 'MVP', 'ETF', 'PIXEL', 'BSc', 'PDF', 'npm', 'SQL', 'Node.js', 'Node', 'Express', 'Google', 'txt', 'Tab'].flatMap(s => [s, ...s.split(', ')]).filter(Boolean).sort((a, b) => b.length - a.length);
const english = (text: string) => { for (const k of KEEP) text = text.replaceAll(k, ' '); return text.match(/[A-Za-z]{3,}/g) ?? []; };

/** Text that sticks out of its box, or is cut by it. */
const cutOff = (page: Page, root: string) => page.evaluate(root => [...document.querySelectorAll<HTMLElement>(`${root} :is(h2,h3,p,li,button,a,span,small,label,b,em,dd,dt,legend,figcaption)`)].filter(e => e.checkVisibility() && !e.closest('svg,.trap') && e.textContent!.trim()).filter(e => {
  const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), box = (e.closest('button,a.btn,li,.stamps a') ?? document.querySelector(root + ' #body') ?? document.querySelector(root))!.getBoundingClientRect();
  return t.width > 0 && !e.closest('.spines,.closed,.photos') && (t.left < box.left - 2 || t.right > box.right + 2) || (getComputedStyle(e).overflow === 'hidden' && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1));
}).map(e => `${e.tagName} ${e.textContent!.slice(0, 40)}`), root);

test('every object speaks Hindi and fits a phone', async ({ page }) => {
  test.slow(); await page.setViewportSize({ width: 390, height: 780 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => localStorage.setItem('atul-office-1', JSON.stringify({ got: ['phone', 'board', 'books', 'lamp', 'cat', 'computer'], pinned: [0, 1], open: [0, 1], books: [0, 1, 2, 3], fact: 3, started: 1 })));
  await start(page, '/hi/'); expect(english(await page.locator('body').innerText())).toEqual([]);
  const check = async (what: string, root = '#panel') => { expect(english(await page.locator(root).innerText()), what).toEqual([]); expect(await cutOff(page, root), what).toEqual([]); };
  await page.route('**/sound/*', r => r.abort()); // so the words of the call are shown and read too
  for (const k of ['phone', 'board', 'books', 'cat', 'safe', 'shelf', 'letter']) { await open(page, k); await expect(page.locator('#panel')).toHaveClass(/on/); await page.waitForTimeout(150); if (k === 'phone') { await expect(page.locator('#words')).toBeVisible(); } await check(k); await page.keyboard.press('Escape'); }
  for (const id of ['folder', 'tools']) { await page.locator('#' + id).click(); await expect(page.locator('#panel')).toHaveClass(/on/); for (const s of await page.locator('#panel summary').all()) await s.click(); await check(id); await page.keyboard.press('Escape'); }
  for (let i = 0; i < c.projects.length; i++) { await open(page, 'shelf'); await page.locator(`#panel [data-p="${i}"]`).click(); if (i === 2) { await check('sealed box'); await page.locator('[data-force]').click(); } await expect(page.locator('#paper')).toHaveClass(/on/); await check('project ' + i, '#paper'); await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); }
  await open(page, 'computer'); for (const k of ['how', 'file', 'sweep', 'snake', 'set']) { await page.locator('#i-' + k).press('Enter'); await expect(page.locator('#w-' + k)).toBeVisible(); await check(k, '#w-' + k); await page.keyboard.press('Escape'); } await check('desktop', '#desk');
});

test('the Hindi pages are in Hindi', async ({ page }) => {
  for (const path of ['resume/', ...c.projects.map(p => `projects/${p.slug}/`), '404.html']) { await page.goto('/hi/' + path); expect(english(await page.locator('body').innerText()), path).toEqual([]); }
});

const hindiFonts = (page: Page) => { const out: string[] = []; page.on('request', r => { if (/devanagari/.test(r.url())) out.push(r.url()); }); return out; };
test('Hindi typefaces load only where Hindi is shown', async ({ page }) => {
  const fonts = hindiFonts(page); await start(page); await roomReady(page); await open(page, 'phone'); await page.waitForTimeout(500); expect(fonts).toEqual([]);
  await start(page, '/hi/'); await roomReady(page); await open(page, 'phone'); await expect.poll(() => fonts.length).toBeGreaterThan(2);
});

test.describe('in a browser set to Hindi', () => {
  test.use({ locale: 'hi-IN' });
  test('the English page offers Hindi once and does not redirect', async ({ page }) => {
    await page.goto('/'); const offer = page.getByRole('link', { name: 'हिन्दी में देखें' }); await expect(offer).toHaveAttribute('href', '/hi/'); await expect(page).toHaveURL(/8787\/$/);
    await page.reload(); await page.locator('body.ready').waitFor(); await expect(offer).toHaveCount(0);
  });
});
