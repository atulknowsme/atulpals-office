import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import worker, { type Env } from '../../worker/index.ts';
import { handleLetter } from '../../worker/letter.ts';

const SITE = 'https://office.example', id = '7d3f1a52-1c4e-4f0e-9a57-0f6a5b1c2d3e';
const good = { text: 'Hello\nthere', from: 'Asha', email: 'asha@example.com', token: 'tok', id, website: '' };
let calls: { url: string; init: RequestInit }[], human: boolean, mail: () => Promise<Response>, allowed: boolean;
const send = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return url.includes('siteverify') ? Response.json({ success: human }) : mail(); }) as unknown as typeof fetch;
const env = { LETTERS: { limit: async () => ({ success: allowed }) }, RESEND_KEY: 'key', TURNSTILE_SECRET: 'sec', MAIL_TO: 'me@example.com', MAIL_FROM: "Atul's office <onboarding@resend.dev>" } as unknown as Env;
const post = (body: unknown, head: Record<string, string> = {}, method = 'POST') => new Request(SITE + '/api/letter', { method, headers: { Origin: SITE, 'CF-Connecting-IP': '1.2.3.4', ...head }, ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}) });
const mails = () => calls.filter(c => c.url.includes('resend'));
const logs = ['log', 'error', 'warn', 'info'] as const;

beforeEach(() => { calls = []; human = allowed = true; mail = async () => Response.json({ id: 'x' }); logs.forEach(k => vi.spyOn(console, k).mockImplementation(() => {})); });
afterEach(() => { for (const k of logs) for (const c of vi.mocked(console[k]).mock.calls) expect(JSON.stringify(c)).not.toMatch(/Hello|Asha|asha@/); vi.restoreAllMocks(); });

test('a good letter reaches only my inbox, and a reply goes to the visitor', async () => {
  const r = await handleLetter(post(good), env, send);
  expect([r.status, await r.json()]).toEqual([200, { ok: true }]);
  expect(mails()).toHaveLength(1);
  const { init } = mails()[0]!, m = JSON.parse(init.body as string);
  expect(m).toMatchObject({ to: ['me@example.com'], reply_to: 'asha@example.com', subject: 'A letter from Asha', from: env.MAIL_FROM });
  expect(m.text).toContain('Hello\nthere');
  expect(m).not.toHaveProperty('html');
  expect(new Headers(init.headers).get('Idempotency-Key')).toBe(id);
});
test('a filled trap field looks sent but is not', async () => {
  const r = await handleLetter(post({ ...good, website: 'spam' }), env, send);
  expect([r.status, calls.length]).toEqual([200, 0]);
});
test('an incomplete letter names the field to fix', async () => {
  const r = await handleLetter(post({ ...good, email: 'nope' }), env, send);
  expect([r.status, await r.json(), calls.length]).toEqual([400, { field: 'email' }, 0]);
});
test.each([['not JSON', '{oops'], ['null', 'null'], ['a bad id', JSON.stringify({ ...good, id: 'x\ny' })]])('%s is refused', async (_n, body) => expect((await handleLetter(post(body), env, send)).status).toBe(400));
test('an oversized request is refused', async () => expect((await handleLetter(post({ ...good, text: 'x'.repeat(11_000) }), env, send)).status).toBe(413));
test('only POST is answered', async () => expect((await handleLetter(post(null, {}, 'GET'), env, send)).status).toBe(405));
test.each(['https://evil.example', ''])('a letter posted from origin %j is refused', async Origin => { expect((await handleLetter(post(good, { Origin }), env, send)).status).toBe(403); expect(calls).toHaveLength(0); });
test('a robot is refused', async () => { human = false; expect((await handleLetter(post(good), env, send)).status).toBe(403); expect(mails()).toHaveLength(0); });
test('too many letters from one address are refused', async () => { allowed = false; expect((await handleLetter(post(good), env, send)).status).toBe(429); });
test('a refusal from the mail service is reported', async () => { mail = async () => new Response('no', { status: 422 }); expect((await handleLetter(post(good), env, send)).status).toBe(502); });
test('a mail service that cannot be reached is reported', async () => { mail = async () => { throw new Error('down for Asha'); }; expect((await handleLetter(post(good), env, send)).status).toBe(502); });

const logged = () => vi.mocked(console.warn).mock.calls.flat().join(' ');
test('a failure names only the step and its code, never the letter', async () => {
  mail = async () => Response.json({ name: 'validation_error', message: 'You cannot write to asha@example.com' }, { status: 403 }); await handleLetter(post(good), env, send); expect(logged()).toBe('letter failed: mail 403 validation_error');
  vi.mocked(console.warn).mockClear(); mail = async () => Response.json({ name: 'Hello Asha' }, { status: 500 }); await handleLetter(post(good), env, send); expect(logged()).toBe('letter failed: mail 500');
  vi.mocked(console.warn).mockClear(); mail = async () => { throw new DOMException('Asha', 'TimeoutError'); }; await handleLetter(post(good), env, send); expect(logged()).toBe('letter failed: mail TimeoutError');
  vi.mocked(console.warn).mockClear(); const refuse = (async () => Response.json({ success: false, 'error-codes': ['invalid-input-secret'] })) as unknown as typeof fetch; await handleLetter(post(good), env, refuse); expect(logged()).toBe('letter failed: robot check 200 invalid-input-secret');
});
test('a refused field is named, and so is a setting that is not an address', async () => {
  mail = async () => Response.json({ name: 'validation_error', message: 'Invalid `reply_to` field. asha@example.com is not right.' }, { status: 400 }); await handleLetter(post(good), env, send); expect(logged()).toBe('letter failed: mail 400 validation_error reply_to');
  vi.mocked(console.warn).mockClear(); calls = []; expect((await handleLetter(post(good), { ...env, MAIL_TO: 'asha-example.com' }, send)).status).toBe(502); expect(logged()).toBe('letter failed: MAIL_TO is not an email address'); expect(mails()).toHaveLength(0);
});
test('a space or line end pasted along with a key does no harm', async () => {
  await handleLetter(post(good), { ...env, RESEND_KEY: ' key\r\n', TURNSTILE_SECRET: 'sec\n', MAIL_TO: 'me@example.com ' }, send);
  expect(JSON.parse(calls[0]!.init.body as string).secret).toBe('sec'); expect(new Headers(mails()[0]!.init.headers).get('Authorization')).toBe('Bearer key'); expect(JSON.parse(mails()[0]!.init.body as string).to).toEqual(['me@example.com']);
});

test('other addresses go to the site files, and unknown api addresses are 404', async () => {
  const ASSETS = { fetch: async () => new Response('page') } as unknown as Env["ASSETS"];
  expect(await (await worker.fetch(new Request(SITE + '/'), { ...env, ASSETS })).text()).toBe('page');
  expect((await worker.fetch(new Request(SITE + '/api/nope'), { ...env, ASSETS })).status).toBe(404);
});
