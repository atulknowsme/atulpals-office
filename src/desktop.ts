/* The old computer: start-up, login, and a small desktop with windows. */
import { app, calm } from './app.ts';
import { count } from './count.ts';
import { $, $$, cover, escaped, wait } from './dom.ts';
import { cableRun } from './games/snake.ts';
import { bugSweeper } from './games/sweeper.ts';
import { lines, t } from './i18n.ts';
import { applySettings } from './office.ts';
import { say } from './panel.ts';
import { isPassword } from './rules.ts';
import type { Clue } from './state.ts';
import { caseFile } from './views.ts';

/** What the office does when something happens on the computer. */
interface Host { find(k: Clue): void; stoodUp(quiet: boolean): void }
interface Program { name: () => string; icon: string; width: number; html?: () => string; run?: (el: HTMLElement, live: () => boolean) => void }

const data = () => app.store.data;
const svg = (p: string) => `<svg viewBox="0 0 46 46" aria-hidden="true">${p}</svg>`;
const WALLS = [['#0b7a75', 'teal'], ['#5b2a4a', 'plum'], ['#2f5d2f', 'moss'], ['#8a4b12', 'rust']] as const;
const APPS: Record<string, Program> = {
  how: { name: () => t('pc.how'), width: 460, icon: svg('<path d="M8 3h22l8 8v32H8z" fill="#fff" stroke="#222" stroke-width="2"/><path d="M14 17h18M14 23h18M14 29h12" stroke="#7a1631" stroke-width="2.5"/>'), html: () => `<div class="txt">${escaped(app.c).how.map(([a, b]) => `<b>${a}</b>${b}`).join('')}</div>` },
  file: { name: () => t('pc.file'), width: 460, icon: svg('<path d="M3 11h15l4 5h21v24H3z" fill="#e2c078" stroke="#222" stroke-width="2"/><path d="M3 20h40" stroke="#222" stroke-width="2"/>'), html: () => `<p style="margin-top:0">${t('file.found', { n: data().got.size })}</p>${caseFile()}` },
  sweep: { name: () => t('pc.sweep'), width: 410, icon: svg('<path d="M3 3h40v40H3z" fill="#cbc8be" stroke="#222" stroke-width="2"/><ellipse cx="23" cy="25" rx="8" ry="11" fill="#c8102e"/><circle cx="23" cy="12" r="5" fill="#111"/><path d="M15 19l-8-4M15 26H6M15 32l-7 5M31 19l8-4M31 26h9M31 32l7 5M23 15v21" stroke="#111" stroke-width="2.5"/>'), run: bugSweeper },
  snake: { name: () => t('pc.snake'), width: 410, icon: svg('<path d="M3 3h40v40H3z" fill="#10231d" stroke="#222" stroke-width="2"/><path d="M9 36h20V24H14V12h16" fill="none" stroke="#e5394f" stroke-width="6" stroke-linejoin="round"/><path d="M29 7h9v10h-9z" fill="#f0ede2"/>'), run: cableRun },
  set: { name: () => t('pc.set'), width: 380, icon: svg('<path d="M4 5h38v28H4z" fill="#cbc8be" stroke="#222" stroke-width="2"/><path d="M9 10h28v18H9z" fill="#0b7a75"/><path d="M14 40h18M23 33v7" stroke="#222" stroke-width="4"/>'), html() { const still = data().settings.lessMotion; return `<b>${t('pc.wallpaper')}</b><div class="swatches">${WALLS.map(([c, n]) => `<button style="background:${c}" data-wall="${c}" aria-label="${t('pc.' + n)}"></button>`).join('')}</div><button class="key ${still ? 'on' : ''}" data-calm="1">${t(still ? 'pc.motionOn' : 'pc.motionOff')}</button><p>${t('pc.resetText')}</p><button class="key" data-reset="1">${t('pc.reset')}</button>`; } }
};

let host: Host, running = false, front = 10, turn = 0;
export const computerOpen = (): boolean => $('#pc').classList.contains('on');

/* ---------- Switching on and logging in ---------- */
export async function openComputer(h: Host): Promise<void> {
  host = h; const pc = $('#pc'), glass = $('#glass'), v = ++turn, stale = () => v !== turn || !computerOpen(), known = data().got.has('computer');
  pc.classList.add('on'); cover('pc'); pc.focus({ preventScroll: true }); if (running) return refreshFile();
  const boot = document.createElement('div'); boot.className = 'boot'; boot.setAttribute('role', 'status'); glass.replaceChildren(boot);
  for (const l of [...lines('pc.boot'), t(known ? 'pc.welcome' : 'pc.locked')]) { boot.textContent += l + '\n'; await wait(calm() ? 0 : 330); if (stale()) return; }
  await wait(calm() ? 0 : 450); if (stale()) return;
  if (known) desktop(); else login();
}
export function closeComputer(quiet = false): void { $('#pc').classList.remove('on'); cover(null); turn++; host.stoodUp(quiet); }

function login(): void {
  let wrong = 0;
  $('#glass').innerHTML = `<div id="desk" style="--paper:#24443e"><form class="win top login" id="lf" style="position:absolute"><div class="bar"><span>${t('pc.login')}</span></div><div class="in"><label for="pw">${t('pc.passwordFor', { name: app.c.name.split(' ')[0]!.toLowerCase() })}</label><input id="pw" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20"><p id="pmsg" role="status" style="margin:4px 0 12px">${t('pc.passwordHint')}</p><div class="row"><button class="key">${t('pc.login')}</button><button class="key" type="button" id="forgot">${t('pc.forgot')}</button><button class="key" type="button" data-pcx="1">${t('pc.standUp')}</button></div></div></form></div>`;
  const pw = $<HTMLInputElement>('#pw'), hint = $('#pmsg'); pw.focus();
  $('#forgot').onclick = () => { hint.textContent = t('pc.tip'); };
  $('#lf').onsubmit = e => {
    e.preventDefault(); if (!isPassword(pw.value)) { hint.textContent = t(++wrong > 1 ? 'pc.tip' : 'pc.wrong'); return pw.select(); }
    host.find('computer'); desktop(); openApp('how');
  };
}

/* ---------- The desktop ---------- */
function desktop(): void {
  running = true;
  $('#glass').innerHTML = `<div id="desk" style="--paper:${data().wall}"><div class="icons">${Object.entries(APPS).map(([k, a]) => `<button class="icon" id="i-${k}" data-app="${k}">${a.icon}<span>${a.name()}</span></button>`).join('')}</div></div><div id="task"><button class="key" data-pcx="1">${t('pc.standUp')}</button><div id="wins"></div><button class="key" data-down="1">${t('pc.shutDown')}</button><span id="clock"></span></div>`;
  tick(); $('#i-how').focus();
}
function tick(): void { const c = $('#clock'); if (c) c.textContent = new Date().toLocaleTimeString(app.lang === 'hi' ? 'hi-IN' : [], { hour: '2-digit', minute: '2-digit' }); }
const windows = () => $$('#desk .win');
const topWindow = () => windows().filter(w => !w.hidden).sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0];
function raise(w: HTMLElement): void { w.hidden = false; w.style.zIndex = String(++front); taskbar(); }
function taskbar(): void {
  const top = topWindow(), had = (document.activeElement as HTMLElement | null)?.dataset.win; for (const w of windows()) w.classList.toggle('top', w === top);
  $('#wins').innerHTML = windows().map(w => `<button class="key ${w === top ? 'on' : ''}" data-win="${w.dataset.id}">${APPS[w.dataset.id!]!.name()}</button>`).join('');
  if (had) $(`#wins [data-win=${had}]`)?.focus({ preventScroll: true });
}
function closeWindow(w: HTMLElement): void { const { id } = w.dataset; w.remove(); taskbar(); $(topWindow() ? '#desk .win.top button' : '#i-' + id)?.focus({ preventScroll: true }); }
function refreshFile(): void { const f = $('#w-file .in'); if (f) f.innerHTML = APPS.file!.html!(); }

function openApp(k: string): void {
  const a = APPS[k]!, old = $('#w-' + k); if (old) { if (k === 'file') refreshFile(); return raise(old); }
  const desk = $('#desk'), n = windows().length, w = document.createElement('section');
  w.className = 'win'; w.id = 'w-' + k; w.dataset.id = k; w.setAttribute('aria-label', a.name()); w.style.width = `min(${a.width}px,96%)`;
  w.innerHTML = `<div class="bar"><span>${a.name()}</span><button data-min="${k}" aria-label="${t('pc.minimise')}">_</button><button data-x="${k}" aria-label="${t('pc.close')}">✕</button></div><div class="in"></div>`; desk.append(w);
  if (a.run) count('game', k === 'sweep' ? 1 : 2);
  const el = $('.in', w); if (a.run) a.run(el, () => computerOpen() && !document.hidden && topWindow() === w); else el.innerHTML = a.html!();
  const W = desk.clientWidth, H = desk.clientHeight;
  w.style.left = Math.max(4, Math.min(W - w.offsetWidth - 4, (W > 700 ? 150 : 4) + n * 46)) + 'px'; w.style.top = Math.max(4, Math.min(H - w.offsetHeight - 4, 24 + n * 30)) + 'px';
  raise(w); ($('[tabindex="0"]', el) ?? $('button', el) ?? $('.bar button', w)).focus({ preventScroll: true });
}

/** Escape closes the front window, or else stands up. */
export function escapeComputer(): void { const w = running && topWindow(); if (w) closeWindow(w); else closeComputer(); }

/* ---------- Clicks and dragging ---------- */
export function bindComputer(): void {
  const pc = $('#pc'); let tapped = '', tappedAt = 0, reminder = 0, drag: { w: HTMLElement; x: number; y: number } | null = null;
  setInterval(tick, 5000);
  pc.addEventListener('click', e => {
    const at = e.target as Element, b = at.closest('button'), w = at.closest<HTMLElement>('.win'), d = b?.dataset ?? {};
    if (w && w.id !== 'lf' && !d.x && !d.min) raise(w); if (!b) return;
    // A mouse needs a double click, like the real thing. Touch and keyboard open at once.
    if (d.app) {
      if (e.detail === 0 || matchMedia('(pointer:coarse)').matches || (tapped === d.app && Date.now() - tappedAt < 600)) { tapped = ''; openApp(d.app); }
      else { tapped = d.app; tappedAt = Date.now(); clearTimeout(reminder); reminder = window.setTimeout(() => { if (tapped === d.app) say(t('say.doubleClick')); }, 900); }
    }
    if (d.win) { const x = $('#w-' + d.win); if (x === topWindow()) { x.hidden = true; taskbar(); } else raise(x); }
    if (d.min) { $('#w-' + d.min).hidden = true; taskbar(); $(`#wins [data-win=${d.min}]`).focus({ preventScroll: true }); }
    if (d.x) closeWindow($('#w-' + d.x));
    if (d.pcx) closeComputer();
    if (d.down) { running = false; const v = turn; $('#glass').innerHTML = `<div class="boot">${t('pc.bye')}</div>`; setTimeout(() => { if (v === turn && computerOpen()) closeComputer(); }, calm() ? 300 : 1100); }
    if (d.wall) { data().wall = d.wall; app.store.save(); $('#desk').style.setProperty('--paper', d.wall); }
    if (d.calm) { const s = data().settings; s.lessMotion = !s.lessMotion; app.store.save(); applySettings(); $('#w-set .in').innerHTML = APPS.set!.html!(); $('#w-set [data-calm]').focus(); }
    if (d.reset === '1') { d.reset = 'sure'; b.textContent = t('pc.resetSure'); }
    else if (d.reset) { app.store.reset(); location.reload(); }
  });
  pc.addEventListener('pointerdown', e => {
    const at = e.target as Element, bar = at.closest('.bar'), w = bar?.parentElement; if (!bar || !w || w.id === 'lf' || at.closest('button')) return;
    raise(w); drag = { w, x: e.clientX - w.offsetLeft, y: e.clientY - w.offsetTop }; bar.setPointerCapture(e.pointerId);
  });
  pc.addEventListener('pointermove', e => { if (!drag) return; const desk = $('#desk'), { w, x, y } = drag; w.style.left = Math.max(60 - w.offsetWidth, Math.min(desk.clientWidth - 60, e.clientX - x)) + 'px'; w.style.top = Math.max(0, Math.min(desk.clientHeight - 40, e.clientY - y)) + 'px'; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { drag = null; });
}
