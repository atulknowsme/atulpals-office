import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import worker, { type Env } from '../../worker/index.ts';
import { handleCount } from '../../worker/count.ts';
import { count, isNewVisit } from '../../src/count.ts';

const SITE = 'https://office.example', good = { event: 'clue', value: 3, lang: 'en', level: 'high', device: 'phone' };
let points: unknown[], allowed: boolean, broken: boolean;
const env = { COUNTS: { writeDataPoint: (p: unknown) => { if (broken) throw new Error('down'); points.push(p); } }, COUNTERS: { limit: async () => ({ success: allowed }) } } as unknown as Env;
const post = (body: unknown, head: Record<string, string> = {}, method = 'POST') => new Request(SITE + '/api/count', { method, headers: { Origin: SITE, 'CF-Connecting-IP': '1.2.3.4', 'User-Agent': 'Secret/1.0', ...head }, ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) });
beforeEach(() => { points = []; allowed = true; broken = false; });
afterEach(() => { vi.unstubAllGlobals(); });

/* ---------- The server ---------- */
test('a count is stored through the site address', async () => { expect((await worker.fetch(post(good), env)).status).toBe(204); expect(points).toHaveLength(1); });
test('only the event, a number, the language, the graphics level and the kind of device are stored', async () => {
  await handleCount(post({ ...good, email: 'asha@example.com', id: 'abc' }), env);
  expect(points).toEqual([{ indexes: ['clue'], blobs: ['clue', 'en', 'high', 'phone'], doubles: [3] }]);
  expect(JSON.stringify(points)).not.toMatch(/1\.2\.3\.4|Secret|asha|abc/);
});
test.each([['an unknown event', { ...good, event: 'email' }], ['an inherited name', { ...good, event: 'toString' }], ['an unknown language', { ...good, lang: 'asha@example.com' }], ['an unknown level', { ...good, level: 'x' }], ['an unknown device', { ...good, device: 'Pixel 9' }],
  ['text as a number', { ...good, value: '3' }], ['a negative number', { ...good, value: -1 }], ['a fraction', { ...good, value: 1.5 }], ['a huge number', { ...good, value: 1e9 }], ['null', 'null'], ['not JSON', '{oops']])('%s is refused', async (_n, body) => {
  expect((await handleCount(post(body), env)).status).toBe(400); expect(points).toEqual([]);
});
test('an oversized request is refused', async () => expect((await handleCount(post({ ...good, more: 'x'.repeat(2000) }), env)).status).toBe(413));
test('only POST is answered', async () => expect((await handleCount(post(null, {}, 'GET'), env)).status).toBe(405));
test('another site cannot add counts', async () => { expect((await handleCount(post(good, { Origin: 'https://evil.example' }), env)).status).toBe(403); expect(points).toEqual([]); });
test('a flood is quietly dropped', async () => { allowed = false; expect((await handleCount(post(good), env)).status).toBe(204); expect(points).toEqual([]); });
test('when counting is down, the page still gets a calm answer', async () => { broken = true; expect((await handleCount(post(good), env)).status).toBe(204); });

/* ---------- The page ---------- */
const page = (sendBeacon?: (url: string, body: string) => boolean, touch = false) => { vi.stubGlobal('navigator', { sendBeacon }); vi.stubGlobal('document', { documentElement: { dataset: { level: 'low' } } }); vi.stubGlobal('matchMedia', () => ({ matches: touch })); };
test('the page sends exactly what the server accepts', async () => {
  const sent: [string, string][] = []; page((url, body) => { sent.push([url, body]); return true; }, true); count('project', 2);
  expect(sent).toEqual([['/api/count', JSON.stringify({ event: 'project', value: 2, lang: 'en', level: 'low', device: 'phone' })]]);
  expect((await handleCount(post(sent[0]![1]), env)).status).toBe(204);
});
test('a failed count never disturbs the page', () => {
  page(() => { throw new Error('blocked'); }); expect(() => count('visit')).not.toThrow();
  page(undefined); expect(() => count('visit')).not.toThrow();
  page(() => false); expect(() => count('visit')).not.toThrow();
});
test.each([['typed in', 'navigate', '', true], ['from LinkedIn', 'navigate', 'https://www.linkedin.com/', true], ['back from the résumé', 'navigate', SITE + '/resume/', false], ['reloaded', 'reload', '', false], ['the Back button', 'back_forward', '', false]])
  ('one visit is counted once: %s', (_n, how, from, yes) => expect(isNewVisit(how, from, SITE)).toBe(yes));
