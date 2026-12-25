/* Writing to Atul: sent directly, with the visitor's own email app as the backup. */
import { checkLetter, letterBody, mailtoUrl, type Letter, type LetterProblem } from '../shared/letter.ts';
import { app, storage } from './app.ts';
import { MARK, SEAL } from './art.ts';
import { $, esc, note } from './dom.ts';
import { t } from './i18n.ts';
import { say, show } from './panel.ts';

export type SendResult = { kind: 'sent' } | { kind: 'fix'; problem: LetterProblem } | { kind: 'backup' };
const PATIENCE = 8000;

export async function sendLetter(l: Letter, token: string, id: string, post: typeof fetch = fetch): Promise<SendResult> {
  const problem = checkLetter(l); if (problem) return { kind: 'fix', problem };
  const stop = new AbortController(); let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_ok, no) => { timer = setTimeout(() => { stop.abort(); no(new Error('late')); }, PATIENCE); });
  try {
    const ask = async () => { const r = await post('/api/letter', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: stop.signal, body: JSON.stringify({ ...l, token, id, website: $trap() }) }); return { status: r.status, body: await r.json() as { ok?: boolean; field?: LetterProblem } }; };
    const { status, body } = await Promise.race([ask(), late]);
    if (status === 200 && body.ok) return { kind: 'sent' };
    if (status === 400 && body.field) return { kind: 'fix', problem: body.field };
  } catch { /* offline, late, or not our server */ } finally { clearTimeout(timer); }
  return { kind: 'backup' };
}
const $trap = () => typeof document === 'undefined' ? '' : $<HTMLInputElement>('#lweb')?.value ?? '';

/* ---------- The draft stays in this browser until it is sent ---------- */
/** `id` stands for one version of the letter, and `sent` is that version. A retry cannot arrive twice, but an edited letter can. */
const DRAFT = 'atul-office-letter', EMPTY = { text: '', from: '', email: '', id: '', sent: '' };
let draft = { ...EMPTY };
export function loadDraft(): void { try { const d = JSON.parse(storage()?.getItem(DRAFT) ?? '{}'); for (const k of ['text', 'from', 'email', 'id', 'sent'] as const) if (typeof d[k] === 'string') draft[k] = d[k]; } catch { /* nothing saved */ } }
function saveDraft() { try { storage()?.setItem(DRAFT, JSON.stringify(draft)); } catch { /* still in memory */ } }
function read() {
  Object.assign(draft, { text: $<HTMLTextAreaElement>('#ltext').value, from: $<HTMLInputElement>('#lfrom').value, email: $<HTMLInputElement>('#lemail').value }); saveDraft();
}

/* ---------- Cloudflare's robot check, loaded only when the letter opens ---------- */
interface Turnstile { render(el: Element, o: object): string; remove(id: string): void }
const KEY = import.meta.env?.VITE_TURNSTILE_KEY ?? '1x00000000000000000000AA'; // Cloudflare's public test key
let token: string | null = null, blocked = false, arrived = () => {}, script: Promise<void> | undefined, widget = '';
const api = () => (window as unknown as { turnstile?: Turnstile }).turnstile;
function askRobotCheck() {
  script ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = () => ok(); s.onerror = () => { script = undefined; s.remove(); no(new Error('blocked')); }; document.head.append(s); });
  token = null; blocked = false;
  script.then(() => {
    const at = $('#robot'); if (!at || !api()) return;
    if (widget) try { api()!.remove(widget); } catch { /* already gone with the old panel */ }
    // The widget renews its token every few minutes, and tries again by itself after an error
    widget = api()!.render(at, { sitekey: KEY, theme: 'light', appearance: 'interaction-only', language: app.lang, callback: (k: string) => { token = k; arrived(); }, 'expired-callback': () => { token = null; }, 'error-callback': () => { token = null; } });
  }).catch(() => { blocked = true; arrived(); });
}
/** The newest token, waiting for one if needed. Each token works once. */
async function takeToken(): Promise<string | null> {
  if (!token && !blocked) await Promise.race([new Promise<void>(r => { arrived = r; }), new Promise(r => setTimeout(r, PATIENCE))]);
  const k = token; token = null; return k;
}

/* ---------- What the visitor sees ---------- */
const first = () => app.c.name.split(' ')[0]!;
const stamps = () => `<ul class="stamps">${app.c.social.filter(s => s.url).map(s => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener" style="--c:${s.colour}"><svg viewBox="0 0 48 48" aria-hidden="true" fill="currentColor">${MARK[s.mark] ?? ''}</svg><b>${esc(s.name)}</b><span>${esc(s.handle)}</span></a></li>`).join('')}</ul>`;
const envelope = () => `<div class="envelope"><i></i><p>${esc(app.c.name)}<br>${esc(app.c.place)}</p>${SEAL}</div>`;

export const letterView = (): string => `<h2>${t('letter.title')}</h2><form id="lform" novalidate><label for="ltext">${t('letter.dear', { name: first() })}</label><textarea id="ltext" rows="6" maxlength="1200" placeholder="${t('letter.placeholder')}">${esc(draft.text)}</textarea><div class="sig"><label for="lfrom">${t('letter.yours')}</label><input id="lfrom" maxlength="60" autocomplete="name" placeholder="${t('letter.yourName')}" value="${esc(draft.from)}"></div><div class="sig"><label for="lemail">${t('letter.reply')}</label><input id="lemail" type="email" maxlength="254" autocomplete="email" placeholder="${t('letter.yourEmail')}" value="${esc(draft.email)}"></div><div class="trap" aria-hidden="true"><label for="lweb">${t('letter.trap')}</label><input id="lweb" tabindex="-1" autocomplete="off"></div><div id="robot"></div><div id="msg" role="status"></div><div class="row"><button data-letter="send">${t('letter.send')}</button></div></form><p class="fine">${t('letter.privacy')}</p><h3>${t('letter.find')}</h3>${stamps()}`;

const sentView = (email: string) => `<h2>${t('letter.sentTitle')}</h2>${envelope()}<p>${t('letter.sentText', { email: esc(email) })}</p><div class="row"><button class="tape" data-go="letter">${t('letter.another')}</button></div><h3>${t('letter.find')}</h3>${stamps()}`;
const backupView = () => `<h2>${t('letter.backupTitle')}</h2>${envelope()}<p>${t('letter.backupText', { email: `<b>${app.c.email}</b>` })}</p><div class="row"><a class="btn" href="${esc(mailtoUrl(draft, app.c.email, t('letter.subject', { name: draft.from.trim() })))}">${t('letter.openMail')}</a><button data-letter="copy">${t('letter.copy')}</button><button class="tape" data-go="letter">${t('letter.back')}</button></div><div id="msg" role="status"></div>`;

export function bindLetter(root: HTMLElement): void {
  askRobotCheck();
  const form = $<HTMLFormElement>('#lform', root); let busy = false;
  form.addEventListener('input', read);
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (busy) return; read();
    const fix = (p: LetterProblem) => { $('#msg').innerHTML = note(t('letter.problem.' + p), true); $({ text: '#ltext', from: '#lfrom', email: '#lemail' }[p]).focus(); };
    const problem = checkLetter(draft); if (problem) return fix(problem);
    busy = true; const b = $('[data-letter=send]', form), here = app.visit; b.setAttribute('aria-disabled', 'true'); b.textContent = t('letter.sending');
    const letter = { text: draft.text, from: draft.from, email: draft.email }, version = JSON.stringify(letter);
    if (draft.sent !== version) { draft.id = newId(); draft.sent = version; } saveDraft();
    const key = await takeToken();
    const r: SendResult = key === null ? { kind: 'backup' } : await sendLetter(letter, key, draft.id);
    busy = false;
    if (r.kind === 'sent') { draft = { ...EMPTY }; saveDraft(); }
    onResult(r);
    if (here !== app.visit || app.opened !== 'letter') return say(t(r.kind === 'sent' ? 'letter.sentTitle' : 'say.notSent')); // the visitor has moved on
    if (r.kind === 'fix') { b.removeAttribute('aria-disabled'); b.textContent = t('letter.send'); askRobotCheck(); return fix(r.problem); }
    show('letter', 'stationery', r.kind === 'sent' ? sentView(letter.email) : backupView());
  });
}
/** Lets the rest of the office react, for sounds and counting. */
let onResult: (r: SendResult) => void = () => {};
export const whenLetterEnds = (f: (r: SendResult) => void): void => { onResult = f; };

/** `randomUUID` exists only on secure pages. */
const newId = () => crypto.randomUUID?.() ?? '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0]! & 15 >> +c / 4).toString(16));

export async function copyLetter(): Promise<void> {
  const text = letterBody(draft); let ok = true;
  try { await navigator.clipboard.writeText(text); } catch { const a = document.createElement('textarea'); a.value = text; $('#body').append(a); a.select(); try { ok = document.execCommand('copy'); } catch { ok = false; } a.remove(); }
  const m = $('#msg'); if (m) m.innerHTML = note(t(ok ? 'letter.copied' : 'letter.noCopy'), !ok);
}
