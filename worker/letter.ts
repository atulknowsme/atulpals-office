/* Takes a letter from the page and puts it in Atul's inbox. Nothing is stored. If sending fails, only the step and its error code are logged, never anything from the letter. */
import { checkLetter, letterBody, type Letter } from '../shared/letter.ts';
import type { Env } from './index.ts';

const MAX_BODY = 10_000, ID = /^[0-9a-f-]{36}$/i;
const answer = (status: number, body: object = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

/** Codes are short words such as `validation_error`. Anything else could hold a visitor's words, so it is dropped. */
const failed = (step: string, status: number | string, code?: unknown, field = '') => console.warn(['letter failed:', step, status, typeof code === 'string' && /^[a-z_-]{1,40}$/.test(code) ? code : '', field].filter(Boolean).join(' '));
/** Resend names a wrong field like this: Invalid `to` field. */
const fieldIn = (message: unknown) => /`(to|from|reply_to|subject|text)`/.exec(String(message))?.[1];
const nameOf = (e: unknown) => e instanceof Error || e instanceof DOMException ? e.name : 'Error';

export async function handleLetter(req: Request, env: Env, send: typeof fetch = fetch): Promise<Response> {
  if (req.method !== 'POST') return answer(405);
  if (req.headers.get('Origin') !== new URL(req.url).origin) return answer(403);
  const ip = req.headers.get('CF-Connecting-IP') ?? 'unknown';
  if (!(await env.LETTERS.limit({ key: ip })).success) return answer(429);

  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY) return answer(413);
  let body: (Letter & { token: string; id: string; website?: string }) | null;
  try { body = JSON.parse(raw); } catch { return answer(400); }
  if (typeof body !== 'object' || body === null) return answer(400);
  if (body.website) return answer(200, { ok: true }); // a robot filled the trap field: let it think it worked
  const field = checkLetter(body);
  if (field) return answer(400, { field });
  if (typeof body.id !== 'string' || !ID.test(body.id)) return answer(400);

  let step = 'robot check';
  try {
    const check = await send('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(3000),
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET.trim(), response: body.token, remoteip: ip })
    });
    const human = await check.json() as { success: boolean; 'error-codes'?: string[] };
    if (!human.success) { failed(step, check.status, human['error-codes']?.[0]); return answer(403); }
    step = 'mail'; const inbox = env.MAIL_TO.trim();
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(inbox)) { failed('MAIL_TO', 'is not an email address'); return answer(502); }
    const mail = await send('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(4000),
      headers: { Authorization: `Bearer ${env.RESEND_KEY.trim()}`, 'Content-Type': 'application/json', 'Idempotency-Key': body.id },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [inbox], reply_to: body.email.trim(), subject: `A letter from ${body.from.trim()}`, text: letterBody(body) })
    });
    if (mail.ok) return answer(200, { ok: true });
    const why = await mail.json().catch(() => null) as { name?: unknown; message?: unknown } | null;
    failed(step, mail.status, why?.name, fieldIn(why?.message)); return answer(502);
  } catch (e) { failed(step, nameOf(e)); return answer(502); }
}
