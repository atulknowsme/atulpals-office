/* Writes every page as real HTML, so search engines and visitors without JavaScript can read it. */
import { content, type Content } from '../src/content/index.ts';
import { esc } from '../src/dom.ts';
import { here, pathInLang, setLang, t, type Lang } from '../src/i18n.ts';
import { handleOf, hireSheet, projectSheet, resumeSheet } from '../src/sheets.ts';
import { shell, siteLinks } from '../src/shell.ts';

export interface Page {
  path: string; lang: Lang; title: string; description: string; html: string; head: string;
  /** The 3D office, which needs the script. Every other page is a document. */
  office: boolean;
  /** In the sitemap, and open to search engines */
  listed: boolean;
}
const LIMIT = 155, NAMES: Record<Lang, string> = { en: 'English', hi: 'हिन्दी' };
const cut = (s: string) => s.length <= LIMIT ? s : s.slice(0, LIMIT - 1).replace(/\s+\S*$/, '') + '…';
/** `<` must not close the script tag early. */
const json = (o: object) => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`;

export async function buildPages(all: Record<Lang, Content> = content, langs: Lang[] = ['en', 'hi'], site = '', ownership = ''): Promise<Page[]> {
  const out: Page[] = [];
  for (const lang of langs) {
    await setLang(lang);
    const c = all[lang], handle = handleOf(c), who = { name: c.name, role: c.role, handle }, other = langs.find(l => l !== lang);
    const person = { '@type': 'Person', name: c.name, alternateName: [handle, ...Object.values(all).map(o => o.name).filter(n => n !== c.name && !(langs.length === 1 && n !== all[langs[0]!].name))], jobTitle: c.role, url: site + here(''), address: { '@type': 'PostalAddress', addressLocality: 'Mumbai', addressCountry: 'IN' }, knowsAbout: c.books.slice(0, 2).map(b => b.skills).join(', ').split(', '), sameAs: c.social.map(s => s.url).filter(Boolean) };
    const add = (path: string, title: string, description: string, html: string, data: object | null, office = false) => {
      const address = site + path, preview = `${site}/img/preview-${lang}.jpg`, listed = data !== null;
      const links = !listed ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${address}">` + (other ? [...langs.map(l => [l, l]), ['x-default', 'en']].map(([name, l]) => `<link rel="alternate" hreflang="${name}" href="${site}${pathInLang(path, l as Lang)}">`).join('') : '');
      const tags = { 'og:type': office ? 'website' : 'article', 'og:title': title, 'og:description': cut(description), 'og:url': address, 'og:image': preview, 'og:image:width': '1200', 'og:image:height': '630', 'og:locale': lang === 'hi' ? 'hi_IN' : 'en_IN', 'og:site_name': t('header.brand') };
      const head = `<title>${esc(title)}</title><meta name="description" content="${esc(cut(description))}">${links}${Object.entries(tags).map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`).join('')}<meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/icon.svg" type="image/svg+xml"><meta name="theme-color" content="#0d2a24">${data ? json(data) : ''}`;
      const flip = other && listed ? `<a class="btn card" href="${pathInLang(path, other)}" lang="${other}" hreflang="${other}">${NAMES[other]}</a>` : '';
      const body = office ? html : `<header><a class="btn" href="${here('')}">${t('header.brand')}</a>${flip}</header><main id="sheet">${html}</main><footer>${siteLinks(c)}</footer>`;
      out.push({ path, lang, title, description: cut(description), html: body, head, office, listed });
    };
    // Google takes the site's name from the front page. One name for both languages, because it is one site.
    const office = { '@type': 'WebSite', url: site + '/', name: "Atul Pal's office", alternateName: ['Atul Pal Office', handle, c.name] };
    add(here(''), t('page.homeTitle', who), t('page.homeText', who), shell(c), { '@graph': [{ '@type': 'ProfilePage', url: site + here(''), mainEntity: person }, office] }, true);
    if (ownership) out.at(-1)!.head += `<meta name="google-site-verification" content="${esc(ownership)}">`;
    add(here('hire/'), t('page.hireTitle', who), t('page.hireText', who), hireSheet(c), { '@type': 'Service', name: t('hire.title'), serviceType: 'Software development', url: site + here('hire/'), provider: person, areaServed: { '@type': 'City', name: 'Mumbai' } });
    add(here('resume/'), t('page.resumeTitle', who), t('page.resumeText', who), resumeSheet(c), { '@type': 'ProfilePage', url: site + here('resume/'), mainEntity: person });
    c.projects.forEach((p, i) => { const path = here(`projects/${p.slug}/`); add(path, t('page.projectTitle', { ...who, project: p.name }), p.short, projectSheet(p, i, true), { '@type': 'CreativeWork', name: p.name, description: p.built, url: site + path, author: { '@type': 'Person', name: c.name, url: site + here('') }, ...(p.link ? { sameAs: p.link[1] } : {}) }); });
    add(here('404.html'), t('page.missingTitle'), t('page.missingText'), `<h1>${t('page.missingTitle')}</h1><p>${t('page.missingText')}</p><div class="row"><a class="btn" href="${here('')}">${t('page.toOffice')}</a></div>`, null);
  }
  return out;
}

/** Puts a page into the built template. Documents keep the styles and lose the script. */
export function fill(template: string, p: Page): string {
  const base = p.office ? template : template.replace(/<script type="module"[^>]*><\/script>|<link rel="modulepreload"[^>]*>/g, '').replace('<body>', '<body class="page">');
  return base.replace('%LANG%', p.lang).replace('<!--head-->', () => p.head).replace('<!--body-->', () => p.html);
}

export function sitemap(pages: Page[], site: string): string {
  const listed = pages.filter(p => p.listed), bare = (p: Page) => pathInLang(p.path, 'en');
  const one = (p: Page) => { const twins = listed.filter(q => bare(q) === bare(p)); return `<url><loc>${site}${p.path}</loc>${twins.length > 1 ? twins.map(q => `<xhtml:link rel="alternate" hreflang="${q.lang}" href="${site}${q.path}"/>`).join('') : ''}</url>`; };
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${listed.map(one).join('\n')}\n</urlset>\n`;
}
/** Test builds ask search engines to stay away. */
export const robots = (site: string, live: boolean): string => live ? `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${site}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n';
