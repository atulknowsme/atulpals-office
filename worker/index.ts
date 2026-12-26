import type { AnalyticsEngineDataset, Fetcher, RateLimit } from '@cloudflare/workers-types/experimental';
import { handleCount } from './count.ts';
import { handleLetter } from './letter.ts';

export interface Env {
  ASSETS: Fetcher; LETTERS: RateLimit; COUNTERS: RateLimit; COUNTS: AnalyticsEngineDataset;
  RESEND_KEY: string; TURNSTILE_SECRET: string; MAIL_TO: string; MAIL_FROM: string;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/letter') return handleLetter(req, env);
    if (pathname === '/api/count') return handleCount(req, env);
    if (pathname.startsWith('/api/')) return new Response(null, { status: 404 });
    return env.ASSETS.fetch(req as never) as unknown as Promise<Response>;
  }
};
