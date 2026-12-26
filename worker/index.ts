import type { AnalyticsEngineDataset, Fetcher, RateLimit } from '@cloudflare/workers-types/experimental';
import { handleCount } from './count.ts';
import { handleLetter } from './letter.ts';

export interface Env {
  ASSETS: Fetcher; LETTERS: RateLimit; COUNTERS: RateLimit; COUNTS: AnalyticsEngineDataset;
  RESEND_KEY: string; TURNSTILE_SECRET: string; MAIL_TO: string; MAIL_FROM: string;
}

/** Shows Google Search Console that the site is Atul's. As a plain file, Cloudflare would redirect it. Keep it, or the proof is lost. */
const OWNER = 'google694ca988c541f626.html';

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === '/' + OWNER) return new Response('google-site-verification: ' + OWNER, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    if (pathname === '/api/letter') return handleLetter(req, env);
    if (pathname === '/api/count') return handleCount(req, env);
    if (pathname.startsWith('/api/')) return new Response(null, { status: 404 });
    return env.ASSETS.fetch(req as never) as unknown as Promise<Response>;
  }
};
