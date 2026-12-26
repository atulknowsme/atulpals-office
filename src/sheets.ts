/* Typewritten sheets: the project files and the résumé. Used by the office and at build time, so no document here. */
import type { Content, Project, Row } from './content/index.ts';
import { photo } from './art.ts';
import { esc, link } from './dom.ts';
import { here, t } from './i18n.ts';

const part = (key: string, html: string) => `<h3>${t('paper.' + key)}</h3><p>${html}</p>`;
/** `own` is true on the project's own page, where it needs a main heading and no link to itself. */
export function projectSheet(p: Project, i: number, own: boolean): string {
  const h = own ? 'h1' : 'h2';
  return `<p class="no-">${t('paper.no', { n: i + 1 })}</p><${h}>${esc(p.name)}</${h}><p class="case">${esc(p.title)}</p><p>${esc(`${p.year}. ${p.role}.`)}</p><div class="photos">${p.pics.map(photo).join('')}</div>${part('problem', esc(p.problem))}${part('built', esc(p.built))}${part('result', esc(p.result))}${part('tools', esc(p.tools))}${p.link ? part('link', link(p.link)) : ''}${own ? '' : `<p><a href="${here(`projects/${p.slug}/`)}">${t('paper.page')}</a></p>`}`;
}

const facts = (r: readonly Row[]) => `<ul class="facts">${r.map(([a, b, points]) => `<li><b>${esc(a)}</b>${esc(b)}${points ? `<ul>${points.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</ul>`;
export const PDF = 'atul-pal-resume.pdf';
export function resumeSheet(c: Content): string {
  const rows = facts, head = (k: string) => `<h2>${t('resume.' + k)}</h2>`;
  return `<h1>${esc(c.name)}</h1><p class="role">${esc(`${c.role}, ${c.place}`)}</p><p>${esc(c.pitch)}</p>
${rows(c.glance)}
<p class="contact"><a href="mailto:${esc(c.email)}">${esc(c.email)}</a>${c.social.filter(s => s.url).map(s => ` <a href="${esc(s.url)}" rel="me noopener">${esc(s.handle.startsWith('atul') ? `${s.name}: ${s.handle}` : s.name)}</a>`).join('')}</p>
<div class="row"><a class="btn" href="${here(PDF)}" download>${t('resume.pdf')}</a><a class="btn tape" href="${here('')}">${t('resume.office')}</a></div>
${head('experience')}${rows(c.jobs)}
${head('projects')}<ul class="facts">${c.projects.map(p => `<li><b><a href="${here(`projects/${p.slug}/`)}">${esc(p.name)}</a>, ${esc(p.year)}</b>${esc(p.short)} <em>${esc(p.tools)}</em></li>`).join('')}</ul>
${head('skills')}${rows(c.stack)}
${head('education')}${rows(c.education)}
${head('certificate')}${rows(c.certificates)}
${head('looking')}<p>${esc(c.next.want)}</p>`;
}

/** The name used on GitHub, LinkedIn and Instagram. People search for it. */
export const handleOf = (c: Content): string => c.social.find(s => s.mark === 'github')?.handle ?? '';
/** For people looking for a developer. It says plainly who, what and where. */
export function hireSheet(c: Content): string {
  const head = (k: string) => `<h2>${t('hire.' + k)}</h2>`, fiverr = c.social.find(s => s.mark === 'fiverr' && s.url);
  return `<h1>${t('hire.title')}</h1><p>${t('hire.lead', { name: esc(c.name), handle: esc(handleOf(c)), place: esc(c.place) })}</p><p>${esc(c.pitch)}</p>
${head('open')}<p>${esc(c.next.want)}</p>
${head('skills')}${facts(c.stack)}
${head('proof')}<ul class="facts">${c.projects.map(p => `<li><b><a href="${here(`projects/${p.slug}/`)}">${esc(p.name)}</a></b>${esc(p.short)}</li>`).join('')}</ul>
${head('how')}${facts(c.how)}
${head('start')}<div class="row"><a class="btn" href="mailto:${esc(c.email)}">${t('hire.mail')}</a><a class="btn tape" href="${here('resume/')}">${t('hire.resume')}</a><a class="btn tape" href="${here('')}">${t('hire.office')}</a>${fiverr ? `<a class="btn tape" href="${esc(fiverr.url)}" rel="me noopener">${esc(fiverr.name)}</a>` : ''}</div>`;
}
