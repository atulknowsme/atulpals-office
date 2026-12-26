/* The office page before anything runs. Also used at build time, so it must not touch the document. */
import type { Content } from './content/index.ts';
import { esc } from './dom.ts';
import { here, t } from './i18n.ts';
import { handleOf } from './sheets.ts';

/** Plain links to every page: for search engines, and for visitors without JavaScript. */
export const siteLinks = (c: Content): string => `<a href="${here('resume/')}">${t('header.resume')}</a><a href="${here('hire/')}">${t('hire.link')}</a>${c.projects.map(p => `<a href="${here(`projects/${p.slug}/`)}">${esc(p.name)}</a>`).join('')}`;

export const shell = (c: Content): string => `<canvas id="room" aria-label="${t('aria.room')}"></canvas>
<div id="film"></div><div id="scrim"></div>
<header><b>${t('header.brand')}</b><div><button id="tools" aria-label="${t('header.settings')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3v18M17 3v18" stroke="currentColor" stroke-width="2.500"/><rect x="3" y="6" width="8" height="5" rx="1.500" fill="currentColor"/><rect x="13" y="13" width="8" height="5" rx="1.500" fill="currentColor"/></svg><span class="long">${t('header.settings')}</span></button><button id="folder" hidden>${t('header.caseFile')} <span id="count"></span></button><a class="btn card" id="skip" href="${here('resume/')}"><span class="long">${t('header.resumeLong')}</span><span class="short">${t('header.resume')}</span></a></div></header>
<section id="intro">
  <h1>${t('intro.title')}</h1>
  <p id="lead">${t('intro.lead')}</p>
  <div class="row"><button id="start">${t('intro.start')}</button><button id="direct" class="tape" hidden>${t('intro.direct')}</button></div>
  <small>${t('intro.small')}</small>
  <div id="plain" class="plain"><p>${esc(`${c.name} (${handleOf(c)}), ${c.role}, ${c.place}. ${c.intro}`)}</p>${siteLinks(c)}</div>
</section>
<div id="tag" aria-hidden="true"></div>
<div id="say" role="status"></div>
<nav id="nav" aria-label="${t('aria.nav')}"></nav>
<aside id="panel" role="dialog" aria-labelledby="ptitle" tabindex="-1"><div id="prop"><button id="close" aria-label="${t('aria.close')}">✕</button><div id="body"></div></div></aside>
<section id="paper" role="dialog" aria-label="${t('aria.paper')}" tabindex="-1"><div id="sheet"></div><div id="pbar"><button id="prev" class="tape">${t('paper.prev')}</button><button id="pclose">${t('paper.close')}</button><button id="nextp" class="tape">${t('paper.next')}</button></div></section>
<section id="pc" role="dialog" aria-label="${t('aria.pc')}" tabindex="-1"><div id="glass"></div></section>`;
