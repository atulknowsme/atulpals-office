import { expect, test } from '@playwright/test';
import { content } from '../../src/content/index.ts';

const c = content.en;
test.describe('with JavaScript off', () => {
  test.use({ javaScriptEnabled: false });
  test('the home page says who Atul is and links to everything', async ({ page }) => {
    await page.goto('/'); await expect(page.getByRole('heading', { level: 1 })).toHaveText('Who is Atul Pal?');
    await expect(page.getByText(c.intro)).toBeVisible();
    for (const name of ['Résumé', ...c.projects.map(p => p.name)]) await expect(page.locator('#plain').getByRole('link', { name, exact: true })).toBeVisible();
  });
  test('the résumé shows every job, project, skill and contact link', async ({ page }) => {
    await page.goto('/resume/'); const sheet = page.locator('#sheet');
    for (const text of [c.name, c.role, c.email, c.pitch, ...[...c.glance, ...c.jobs, ...c.stack, ...c.education, ...c.certificates].flatMap(([a, b, points = []]) => [a, b, ...points]), ...c.projects.flatMap(p => [p.name, p.short]), c.next.want]) await expect(sheet).toContainText(text);
    for (const s of c.social.filter(s => s.url)) await expect(sheet.locator(`a[href="${s.url}"]`)).toBeVisible();
  });
  test('pages look like paper, and buttons like brass, without any script', async ({ page }) => {
    await page.goto('/resume/'); for (const q of ['#sheet', 'a[download]']) expect(await page.locator(q).evaluate(e => getComputedStyle(e).backgroundImage), q).toContain('gradient');
  });
  test('a project page shows its full text', async ({ page }) => {
    for (const p of c.projects.slice(0, 2)) { await page.goto(`/projects/${p.slug}/`); await expect(page.getByRole('heading', { level: 1 })).toHaveText(p.name); for (const text of [p.problem, p.built, p.result, p.tools]) await expect(page.locator('#sheet')).toContainText(text); }
  });
});

test('nothing scrolls sideways on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  for (const path of ['/resume/', '/hi/resume/', '/projects/designlatch/', '/hi/projects/bhag-naruto-bhag/', '/nope']) {
    await page.goto(path); expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(390);
    expect(await page.evaluate(() => { scrollTo(0, 9999); return scrollY; }), path + ' scrolls down').toBeGreaterThan(path === '/nope' ? -1 : 0);
  }
});

test('an unknown address answers 404 with a themed page', async ({ page }) => {
  for (const [path, lang] of [['/nope', 'en'], ['/hi/nope', 'hi']] as const) { const r = await page.goto(path); expect(r!.status()).toBe(404); await expect(page.locator('html')).toHaveAttribute('lang', lang); await expect(page.locator('#sheet a').first()).toBeVisible(); }
});

test('the résumé can be downloaded, at most two pages long', async ({ page, request }) => {
  for (const base of ['/', '/hi/']) {
    await page.goto(base + 'resume/'); const href = await page.locator('a[download]').getAttribute('href'), r = await request.get(href!);
    expect(r.headers()['content-type']).toContain('pdf'); const count = (await r.body()).toString('latin1').match(/\/Type\s*\/Page\b/g)!.length; expect(count).toBeGreaterThan(0); expect(count).toBeLessThanOrEqual(2);
  }
});

test('every page links to files that exist', async ({ page, request }) => {
  const seen = new Set<string>();
  for (const path of ['/', '/resume/', '/projects/designlatch/', '/hi/']) { await page.goto(path); for (const u of await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('link[href],a[href],img[src],meta[property="og:image"]')].map(e => (e as HTMLLinkElement).href || (e as HTMLImageElement).src || (e as HTMLMetaElement).content))) if (u.startsWith('http://127.0.0.1')) seen.add(u.replace(/#.*/, '')); }
  expect(seen.size).toBeGreaterThan(10); for (const u of seen) expect((await request.get(u)).status(), u).toBe(200);
});

test('until launch, search engines are told to list nothing', async ({ request }) => {
  for (const path of ['/', '/hi/', '/resume/', '/atul-pal-resume.pdf', '/img/glass.webp']) { const r = await request.get(path); expect(r.status(), path).toBe(200); expect(r.headers()['x-robots-tag'], path).toBe('noindex'); }
});

test("Google's ownership file answers at its exact address", async ({ request }) => {
  const r = await request.get('/google694ca988c541f626.html', { maxRedirects: 0 }); expect(r.status()).toBe(200); expect(await r.text()).toBe('google-site-verification: google694ca988c541f626.html');
});
