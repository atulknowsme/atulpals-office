import { afterEach, expect, test, vi } from 'vitest';
import { sendLetter } from '../../src/letter.ts';

const l = { text: 'Hi', from: 'Asha', email: 'a@b.co' }, go = (post: () => Promise<Response>) => sendLetter(l, 'tok', 'id', post as unknown as typeof fetch);
afterEach(() => { vi.useRealTimers(); });

test('an accepted letter is sent', async () => expect(await go(async () => Response.json({ ok: true }))).toEqual({ kind: 'sent' }));
test('a letter to fix names the field', async () => expect(await go(async () => Response.json({ field: 'email' }, { status: 400 }))).toEqual({ kind: 'fix', problem: 'email' }));
test('an incomplete letter never leaves the page', async () => {
  const post = vi.fn();
  expect(await sendLetter({ ...l, from: '' }, 'tok', 'id', post)).toEqual({ kind: 'fix', problem: 'from' });
  expect(post).not.toHaveBeenCalled();
});
test.each([400, 403, 429, 500, 502])('answer %i leads to the backup', async status => expect(await go(async () => Response.json({}, { status }))).toEqual({ kind: 'backup' }));
test('no connection leads to the backup', async () => expect(await go(async () => { throw new TypeError('offline'); })).toEqual({ kind: 'backup' }));
test('a page of HTML in place of an answer leads to the backup', async () => expect(await go(async () => new Response('<html>', { status: 200 }))).toEqual({ kind: 'backup' }));
test('no answer in 8 seconds leads to the backup', async () => {
  vi.useFakeTimers();
  let done = false; const r = go(() => new Promise(() => {})).then(x => { done = true; return x; });
  await vi.advanceTimersByTimeAsync(7900); expect(done).toBe(false);
  await vi.advanceTimersByTimeAsync(200); expect(await r).toEqual({ kind: 'backup' });
});
