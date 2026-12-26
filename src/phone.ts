/* A call that has already begun: the visitor picks up the handset and listens. */
import { app } from './app.ts';
import { $, esc } from './dom.ts';
import { lines, t } from './i18n.ts';
import { playCall } from './speech.ts';

const said = (k: 'first' | 'second') => esc(lines('phone.' + k, { name: app.c.name, role: app.c.role.toLowerCase() }).join(' '));

export const phoneView = (): string => `<h2>${t('phone.title')}</h2><svg id="call" viewBox="0 0 320 150" aria-hidden="true"><defs><linearGradient id="bakelite" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d443d"/><stop offset=".35" stop-color="#1c1815"/><stop offset="1" stop-color="#050404"/></linearGradient></defs><g class="waves" fill="none" stroke="#e2c078" stroke-width="5" stroke-linecap="round"><path d="M72 128Q86 138 100 134"/><path d="M56 134Q80 154 106 146"/><path d="M40 140Q74 170 112 158"/></g><g transform="rotate(-8 160 66)" fill="url(#bakelite)" stroke="#6b5b4e" stroke-width="1.5"><path d="M70 44Q160 6 250 44L250 66Q160 34 70 66Z"/><path d="M56 60Q58 40 84 40Q108 40 110 60L118 92Q118 102 108 102H58Q48 102 48 92Z"/><path d="M210 60Q212 40 236 40Q262 40 264 60L272 92Q272 102 262 102H212Q202 102 202 92Z"/><path d="M52 92H114M206 92H268" stroke="#e2c078" stroke-width="3"/><path d="M92 40Q160 16 228 40" fill="none" stroke="#fff4" stroke-width="3" stroke-linecap="round"/></g></svg><p id="cstat" class="etch" role="status">${t('phone.listening')}</p><div class="row"><button data-call="again">${t('phone.again')}</button></div><div id="words" hidden><div class="strip"><p>${said('first')}</p></div><p class="etch">${t('phone.then')}</p><div class="strip two"><p>${said('second')}</p></div></div>`;

/** Starts the call, whatever the sound setting: picking up the phone is asking to hear it. The words appear only when nothing can be heard. */
export function listen(): void {
  const here = app.visit, state = (s: string, text: string) => { const c = $('#call'); if (here !== app.visit || !c) return; c.setAttribute('class', s); $('#cstat').textContent = t('phone.' + text); $('#words').hidden = text !== 'silent'; };
  state('', 'listening'); playCall(app.lang, { start: () => state('talking', 'listening'), end: () => state('', 'done'), fail: () => state('', 'silent') });
}
