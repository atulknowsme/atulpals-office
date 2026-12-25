import type { Fetcher, RateLimit } from '@cloudflare/workers-types/experimental';
import { handleLetter } from './letter.ts';

export interface Env {
  ASSETS: Fetcher; LETTERS: RateLimit;
  RESEND_KEY: string; TURNSTILE_SECRET: string; MAIL_TO: string; MAIL_FROM: string;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (pathname === '/api/letter') return handleLetter(req, env);
    if (pathname.startsWith('/api/')) return new Response(null, { status: 404 });
    return env.ASSETS.fetch(req as never) as unknown as Promise<Response>;
  }
};
