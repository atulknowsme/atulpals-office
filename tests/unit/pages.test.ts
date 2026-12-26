import { expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { buildPages, fill, robots, sitemap, type Page } from '../../scripts/pages.ts';
import { content } from '../../src/content/index.ts';

const SITE = 'https://office.example', TEMPLATE = '<!DOCTYPE html><html lang="%LANG%"><head><!--head--><script type="module" crossorigin src="/assets/a.js"></script><link rel="stylesheet" crossorigin href="/assets/a.css"></head><body><!--body--></body></html>';
const pages = await buildPages(content, ['en', 'hi'], SITE), listed = pages.filter(p => p.listed);
const at = (path: string, from: Page[] = pages) => from.find(p => p.path === path)!, html = (p: Page) => fill(TEMPLATE, p);
const data = (p: Page) => JSON.parse(html(p).match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]!);

test('there is a home, a résumé and a page for each project, in both languages', () => {
  const en = ['/', '/resume/', '/hire/', ...content.en.projects.map(p => `/projects/${p.slug}/`)];
  expect(listed.map(p => p.path).sort()).toEqual([...en, ...en.map(p => '/hi' + p)].sort());
});
test('every page has one h1, its own language, title and description, and a canonical address', () => {
  for (const p of pages) {
    const h = html(p); expect(h.match(/<h1[ >]/g), p.path).toHaveLength(1); expect(h).toContain(`<html lang="${p.lang}">`);
    expect(p.title.length, p.title).toBeLessThanOrEqual(60); expect(p.description.length, p.description).toBeLessThanOrEqual(155); expect(p.description.length).toBeGreaterThan(20);
    if (p.listed) expect(h).toContain(`<link rel="canonical" href="${SITE}${p.path}">`); else expect(h).toContain('content="noindex"');
  }
  for (const lang of ['en', 'hi']) { const mine = listed.filter(p => p.lang === lang); for (const k of ['title', 'description'] as const) expect(new Set(mine.map(p => p[k])).size).toBe(mine.length); }
});
test('both languages of a page point at each other', () => {
  for (const p of listed) { const bare = p.path.replace(/^\/hi(?=\/)/, ''), h = html(p); for (const [l, path] of [['en', bare], ['hi', '/hi' + bare], ['x-default', bare]]) expect(h).toContain(`<link rel="alternate" hreflang="${l}" href="${SITE}${path}">`); }
});
test('the structured data names Atul and only links that exist', () => {
  const d = data(at('/resume/')); expect(d['@type']).toBe('ProfilePage');
  expect(d.mainEntity).toMatchObject({ '@type': 'Person', name: 'Atul Pal', sameAs: content.en.social.filter(s => s.url).map(s => s.url) });
  expect(data(at('/projects/designlatch/'))).toMatchObject({ '@type': 'CreativeWork', name: 'DesignLatch', author: { name: 'Atul Pal' } });
});
test('searches for the handle or the office can find the site', () => {
  for (const path of ['/', '/hi/']) { const p = at(path); expect(p.title).toContain('atulknowsme'); const [person, site] = [data(p)['@graph'][0].mainEntity, data(p)['@graph'][1]];
    expect(person.alternateName).toContain('atulknowsme'); expect(person.alternateName).toContain(path === '/' ? 'अतुल पाल' : 'Atul Pal'); expect(site).toMatchObject({ '@type': 'WebSite', url: SITE + '/', name: "Atul Pal's office" }); expect(site.alternateName).toContain('atulknowsme'); }
  for (const p of listed) expect(html(p).replace(/<head>.*<\/head>/s, ''), p.path).toContain(/resume|hire/.test(p.path) ? 'atulknowsme' : '');
});
test('the hire page says who, what and where, and every page links to it', () => {
  const h = html(at('/hire/')); expect(h).toContain('<h1>Hire a software developer in Mumbai</h1>'); for (const w of ['Atul Pal', 'software engineer', content.en.next.want, 'mailto:' + content.en.email]) expect(h).toContain(w);
  expect(data(at('/hire/'))).toMatchObject({ '@type': 'Service', provider: { '@type': 'Person', name: 'Atul Pal' }, areaServed: { name: 'Mumbai' } });
  for (const p of listed) expect(html(p), p.path).toContain(p.lang === 'hi' ? 'href="/hi/hire/"' : 'href="/hire/"');
});
test("Google's ownership tag appears on the home page only when set", async () => { expect(html(at('/'))).not.toContain('google-site-verification'); const p = await buildPages(content, ['en'], SITE, 'abc'); expect(html(at('/', p))).toContain('<meta name="google-site-verification" content="abc">'); expect(html(at('/resume/', p))).not.toContain('google-site-verification'); });
test('the sitemap lists every page once and nothing else', () => {
  const urls = [...sitemap(pages, SITE).matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  expect(urls.sort()).toEqual(listed.map(p => SITE + p.path).sort());
});
test('only a live build may be indexed', () => { expect(robots(SITE, true)).toContain('Sitemap: ' + SITE); expect(robots(SITE, false)).toContain('Disallow: /'); });
test('document pages load no script; the office does', () => { expect(html(at('/resume/'))).not.toContain('type="module"'); expect(html(at('/resume/'))).toContain('/assets/a.css'); expect(html(at('/'))).toContain('/assets/a.js'); });
test('content with < in it is escaped, also in structured data', async () => {
  const p0 = content.en.projects[0]!, bad = { ...content.en, projects: [{ ...p0, name: 'A<b>', problem: 'x </script><img src=x>' }] }, p = await buildPages({ en: bad, hi: bad }, ['en'], SITE), h = html(at('/projects/designlatch/', p));
  expect(h).not.toContain('<img src=x>'); expect(h).toContain('A&#60;b&#62;'); expect(data(at('/projects/designlatch/', p)).name).toBe('A<b>');
});
test('a build without Hindi never mentions it, and is not held up by it', async () => {
  const en = await buildPages(content, ['en'], SITE);
  expect(en.map(html).join() + sitemap(en, SITE)).not.toMatch(/\/hi\/|hreflang|हिन्दी/);
  let out = ''; try { execFileSync(process.execPath, ['scripts/check-content.ts', '--live'], { env: { ...process.env, LANGS: 'en', SITE_URL: SITE }, stdio: 'pipe' }); } catch (e) { out = String((e as { stderr: Buffer }).stderr); }
  expect(out).not.toContain('hi:');
});
test('a live build needs the real address', () => {
  let out = ''; try { execFileSync(process.execPath, ['scripts/check-content.ts', '--live'], { env: { ...process.env, SITE_URL: '' }, stdio: 'pipe' }); } catch (e) { out = String((e as { stderr: Buffer }).stderr); }
  expect(out).toContain('SITE_URL');
});
test("a live build refuses Cloudflare's test key", () => {
  const run = (key: string) => { try { execFileSync(process.execPath, ['scripts/check-content.ts', '--live'], { env: { ...process.env, SITE_URL: SITE, VITE_TURNSTILE_KEY: key }, stdio: 'pipe' }); return ''; } catch (e) { return String((e as { stderr: Buffer }).stderr); } };
  expect(run('')).toContain('VITE_TURNSTILE_KEY'); expect(run('1x00000000000000000000AA')).toContain('VITE_TURNSTILE_KEY'); expect(run('0x4AAAAAAAexample')).not.toContain('VITE_TURNSTILE_KEY');
});
