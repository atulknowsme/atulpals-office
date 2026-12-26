/* Counts what happens in the office. No address, name or identifier is stored, so no visitor can be recognised. */
import { isCount } from '../shared/count.ts';
import type { Env } from './index.ts';

const MAX_BODY = 500;
const answer = (status: number) => new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });

export async function handleCount(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return answer(405);
  if (req.headers.get('Origin') !== new URL(req.url).origin) return answer(403);
  const raw = await req.text(); if (raw.length > MAX_BODY) return answer(413);
  let c: unknown; try { c = JSON.parse(raw); } catch { return answer(400); }
  if (!isCount(c)) return answer(400);
  try {
    // The address is only used to stop floods, and is not kept
    if ((await env.COUNTERS.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'unknown' })).success)
      env.COUNTS.writeDataPoint({ indexes: [c.event], blobs: [c.event, c.lang, c.level, c.device], doubles: [c.value] });
  } catch { /* a lost count is not the visitor's problem */ }
  return answer(204);
}
