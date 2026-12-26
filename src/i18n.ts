/* The address decides the language: /hi/… is Hindi, everything else is English. */
import i18next from 'i18next';
import en from './locales/en.json' with { type: 'json' };

export type Lang = 'en' | 'hi';
let lang: Lang = 'en';

export const langFromPath = (path: string): Lang => /^\/hi(\/|$)/.test(path) ? 'hi' : 'en';
export function pathInLang(path: string, to: Lang): string {
  const bare = path.replace(/^\/hi(?=\/|$)/, '') || '/';
  return to === 'hi' ? '/hi' + bare : bare;
}

export async function setLang(to: Lang): Promise<void> {
  const words = to === 'hi' ? (await import('./locales/hi.json', { with: { type: 'json' } })).default : en;
  lang = to;
  // Values are escaped where they meet the page, not here: some lines hold markup of our own
  await i18next.init({ lng: to, resources: { [to]: { translation: words } }, interpolation: { escapeValue: false }, showSupportNotice: false } as Parameters<typeof i18next.init>[0]);
}
/** An address inside the site, in the current language: here('resume/') */
export const here = (path: string): string => pathInLang('/' + path, lang);
export const t = (key: string, vars?: Record<string, string | number>): string => i18next.t(key, vars ?? {}) as string;
export const lines = (key: string, vars?: Record<string, string>): string[] => i18next.t(key, { ...vars, returnObjects: true }) as unknown as string[];

/** The pieces a typewriter adds one at a time. A Hindi letter and its vowel sign are one piece. */
export const typed = (text: string, l: Lang): string[] =>
  l === 'en' ? Array.from(text) : Array.from(new Intl.Segmenter(l, { granularity: 'grapheme' }).segment(text), s => s.segment);
