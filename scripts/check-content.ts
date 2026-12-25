/* Finds content that must not go live. `--live` makes problems stop the build. */
import { pathToFileURL } from 'node:url';
import type { Content } from '../src/content/index.ts';

export function contentProblems(c: Content): string[] {
  const out = c.drafts.map(d => `not confirmed by Atul: ${d}`);
  if (c.projects.length < 3) out.push(`only ${c.projects.length} projects; the evidence board needs 3`);
  for (const p of c.projects) for (const k of ['name', 'problem', 'built', 'result', 'tools'] as const) if (!p[k].trim()) out.push(`project ${p.name || p.slug} has no ${k}`);
  for (const s of c.social) if (s.url && !s.url.startsWith('https://')) out.push(`social link ${s.name} must start with https://`);
  return out;
}

/** Languages in this build: LANGS=en leaves Hindi out. */
export const builtLangs = (): ('en' | 'hi')[] => process.env.LANGS === 'en' ? ['en'] : ['en', 'hi'];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { content } = await import('../src/content/index.ts'), live = process.argv.includes('--live');
  const found = builtLangs().flatMap(l => contentProblems(content[l]).map(p => `${l}: ${p}`));
  if (live && !process.env.SITE_URL?.startsWith('https://')) found.push('SITE_URL must hold the address of the site, starting with https://');
  if (live && !process.env.VITE_TURNSTILE_KEY?.startsWith('0x')) found.push('VITE_TURNSTILE_KEY must hold the real Turnstile site key; the test key would block every letter');
  if (found.length) { (live ? console.error : console.warn)(`${live ? 'Cannot go live' : 'Before going live'}:\n  ${found.join('\n  ')}`); if (live) process.exit(1); }
}
