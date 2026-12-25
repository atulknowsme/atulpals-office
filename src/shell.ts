/* The office page before anything runs. Also used at build time, so it must not touch the document. */
import { t } from './i18n.ts';

export const shell = (base: string): string => `<canvas id="room" aria-label="${t('aria.room')}"></canvas>
<div id="film"></div><div id="scrim"></div>
<header><b>${t('header.brand')}</b><div><button id="folder" hidden>${t('header.caseFile')} <span id="count"></span></button><a class="btn card" id="skip" href="${base}resume/"><span class="long">${t('header.resumeLong')}</span><span class="short">${t('header.resume')}</span></a></div></header>
<section id="intro">
  <h1>${t('intro.title')}</h1>
  <p id="lead">${t('intro.lead')}</p>
  <div class="row"><button id="start">${t('intro.start')}</button><button id="direct" class="tape" hidden>${t('intro.direct')}</button></div>
  <small>${t('intro.small')}</small>
</section>
<div id="tag" aria-hidden="true"></div>
<div id="say" role="status"></div>
<nav id="nav" aria-label="${t('aria.nav')}"></nav>
<aside id="panel" role="dialog" aria-labelledby="ptitle" tabindex="-1"><div id="prop"><button id="close" aria-label="${t('aria.close')}">✕</button><div id="body"></div></div></aside>
<section id="paper" role="dialog" aria-label="${t('aria.paper')}" tabindex="-1"><div id="sheet"></div><div id="pbar"><button id="prev" class="tape">${t('paper.prev')}</button><button id="pclose">${t('paper.close')}</button><button id="nextp" class="tape">${t('paper.next')}</button></div></section>
<section id="pc" role="dialog" aria-label="${t('aria.pc')}" tabindex="-1"><div id="glass"></div></section>`;
