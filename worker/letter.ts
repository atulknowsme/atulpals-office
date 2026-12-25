/* Takes a letter from the page and puts it in Atul's inbox. Nothing is stored, and nothing about it is logged. */
import { checkLetter, letterBody, type Letter } from '../shared/letter.ts';
import type { Env } from './index.ts';

const MAX_BODY = 10_000, ID = /^[0-9a-f-]{36}$/i;
const answer = (status: number, body: object = {}) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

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

  try {
    const check = await send('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(3000),
      body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: body.token, remoteip: ip })
    });
    if (!(await check.json() as { success: boolean }).success) return answer(403);
    const mail = await send('https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(4000),
      headers: { Authorization: `Bearer ${env.RESEND_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': body.id },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [env.MAIL_TO], reply_to: body.email.trim(), subject: `A letter from ${body.from.trim()}`, text: letterBody(body) })
    });
    return mail.ok ? answer(200, { ok: true }) : answer(502);
  } catch { return answer(502); }
}
