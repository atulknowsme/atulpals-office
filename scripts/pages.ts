/* Writes every page as real HTML, so search engines and visitors without JavaScript can read it. */
import { content, type Content } from '../src/content/index.ts';
import { esc } from '../src/dom.ts';
import { setLang, t, type Lang } from '../src/i18n.ts';
import { shell } from '../src/shell.ts';

export interface Page { path: string; lang: Lang; title: string; description: string; html: string }

export async function buildPages(all: Record<Lang, Content> = content, langs: Lang[] = ['en', 'hi']): Promise<Page[]> {
  const out: Page[] = [];
  for (const lang of langs) {
    await setLang(lang);
    const c = all[lang], base = lang === 'hi' ? '/hi/' : '/', who = { name: c.name, role: c.role };
    out.push({ path: base, lang, title: t('page.homeTitle', who), description: t('page.homeText', who), html: shell(base) });
  }
  return out;
}

export const fill = (template: string, p: Page): string => template
  .replace('%LANG%', p.lang)
  .replace('<!--head-->', () => `<title>${esc(p.title)}</title>\n<meta name="description" content="${esc(p.description)}">`)
  .replace('<!--body-->', () => p.html);
