/* Moving around: walking to objects, picking them up, putting them down. */
import { app, calm } from './app.ts';
import { count } from './count.ts';
import { $, wait } from './dom.ts';
import { closeComputer, computerOpen, openComputer } from './desktop.ts';
import { t } from './i18n.ts';
import { bindLetter, letterView } from './letter.ts';
import { drawStrings, resetClue } from './clues.ts';
import { nameOf } from './names.ts';
import { hidePanel, say, show } from './panel.ts';
import { listen } from './phone.ts';
import { hidePaper, paperOpen, showPaper } from './paper.ts';
import { createGraphics, type Level } from './quality.ts';
import type { Room, SpotName } from './room/scene.ts';
import { isSealed } from './rules.ts';
import { bindSettings, settingsView } from './settings.ts';
import { applySound, sfx } from './sound.ts';
import { CLUES, type Clue } from './state.ts';
import { sealedView, SKIN, VIEWS } from './views.ts';

let room: Room | null = null, level: Level;
/** The room, once Auto has stopped it because this computer cannot move it */
let stopped: Room | null = null;
const aim = (k: SpotName | null) => room?.aim(k);
const light = (on: boolean) => room?.ultraviolet(on);
/** Waits for a camera move, or not at all when there is none to see. */
const walk = (ms: number) => wait(calm() || !room ? 0 : ms);

/* ---------- Graphics and settings ---------- */
const net = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
const graphics = createGraphics(
  { memory: net.deviceMemory, cores: net.hardwareConcurrency, touch: matchMedia('(pointer:coarse)').matches, saveData: !!net.connection?.saveData },
  devicePixelRatio, (l, name) => { level = l; document.documentElement.dataset.level = name; room?.setLevel(l); }, standStill);
let chosen = '';
export function applySettings(): void {
  const { graphics: g } = app.store.data.settings;
  document.body.classList.toggle('calm', calm());
  if (g === chosen) return; // choosing again would undo what Auto has learned
  if (stopped) { room = stopped; stopped = null; delete $('#room').dataset.still; room.pause(computerOpen()); document.body.classList.remove('flat'); } // the visitor wants it moving
  graphics.choose(chosen = g);
}
/** Far too slow to move: keep the last picture, and let the list of objects be the menu. */
function standStill(): void {
  if (!room) return; room.aim(null); room.pause(true); stopped = room; room = null; $('#room').dataset.still = 'yes';
  document.body.classList.add('flat'); say(t('say.still'));
}

/** Looks closer, or steps back, at the middle of the picture */
export const zoom = (factor: number): void => room?.zoom(factor);

export async function loadRoom(): Promise<void> {
  /** Without 3D, the list of objects becomes the menu. */
  const flat = () => { room = stopped = null; document.body.classList.add('flat'); say(t('say.no3d')); };
  try {
    const { buildRoom } = await import('./room/scene.ts');
    room = await buildRoom($<HTMLCanvasElement>('#room'), { store: app.store, content: app.c, level, onPick: k => { if (k) void examine(k); else leave(); }, onLost: flat, onFrame: graphics.frame });
    room.setLevel(level); room.pause(computerOpen()); // both may have changed while the room loaded
    Object.assign(window, { office: room }); // for the browser tests
  } catch (e) { console.error(e); flat(); }
}

/* ---------- The list of objects, for keyboards, screen readers and devices without 3D ---------- */
export function nav(): void {
  const got = app.store.data.got as Set<string>;
  $('#nav').innerHTML = ['shelf', 'letter', ...CLUES].map(k => `<button id="go-${k}" data-go="${k}" class="${got.has(k) ? 'done' : ''}">${nameOf(k)}</button>`).join('');
  $('#count').textContent = t('header.count', { n: got.size }); $('#folder').hidden = !document.body.classList.contains('play');
}

/** A solved clue: its page flies into the case file. */
export function find(k: Clue): void {
  if (!app.store.solve(k)) return;
  count('clue', CLUES.indexOf(k) + 1); if (k === 'safe') count('case-closed');
  const had = document.activeElement?.id; nav(); if (had?.startsWith('go-')) $('#' + had)?.focus({ preventScroll: true });
  say(t('say.newPage', { page: t('title.' + k) })); if (calm()) return;
  const slip = document.createElement('div'), folder = $('#folder'), f = folder.getBoundingClientRect(), dx = f.left + f.width / 2 - innerWidth / 2, dy = f.top + f.height / 2 - innerHeight * .46;
  slip.className = 'slip'; slip.textContent = t('title.' + k); document.body.append(slip);
  slip.animate([{ transform: 'translateY(60px) scale(.6) rotate(-9deg)', opacity: 0 }, { transform: 'rotate(-3deg)', opacity: 1, offset: .25 }, { transform: 'rotate(-3deg)', opacity: 1, offset: .6 }, { transform: `translate(${dx}px,${dy}px) scale(.1) rotate(14deg)`, opacity: .7 }], { duration: 1700, easing: 'ease-in-out' })
    .onfinish = () => { slip.remove(); folder.classList.remove('bump'); void folder.offsetWidth; folder.classList.add('bump'); };
}

/* ---------- Picking up and putting down ---------- */
function pickUp(k: string): void {
  resetClue(); sfx(k === 'phone' ? 'phone' : k === 'books' ? 'book' : 'paper');
  if (k === 'letter') { show(k, 'stationery', letterView()); bindLetter($('#body')); return; }
  if (k === 'settings') { show(k, 'fuse', settingsView()); bindSettings($('#body'), () => { applySettings(); applySound(); sfx('click'); }); return; }
  if (k === 'cat') { app.store.data.fact++; app.store.save(); sfx('purr'); }
  show(k, k === 'safe' && app.store.data.got.has('safe') ? 'letter' : SKIN[k]!, VIEWS[k]!());
  if (k === 'board') drawStrings();
  if (k === 'phone') listen();
  if (k === 'phone' || k === 'cat' || k === 'lamp') find(k);
}

export async function examine(k: string): Promise<void> {
  const v = ++app.visit, stale = () => v !== app.visit;
  if (/^p\d+$/.test(k)) return openProject(+k.slice(1));
  if (k === 'computer') {
    hidePanel(); light(false); aim('computer'); await walk(750); if (stale()) return;
    aim('glass'); await walk(1100); if (stale()) return;
    sfx('boot'); room?.pause(true); return openComputer({ find, stoodUp });
  }
  if (k === 'lamp') {
    hidePanel(); aim('lamp');
    if (app.store.data.pinned.size < 3) { say(t('say.plainBulb')); await wait(1900); if (!stale()) aim(null); return; }
    await walk(700); if (stale()) return;
    light(true); sfx('click'); aim('wall'); say(t('say.uv')); await walk(1900); if (!stale()) pickUp('lamp'); return;
  }
  light(false); app.opened = k;
  const inHand = k === 'folder' || k === 'settings'; aim(inHand ? null : k as SpotName);
  if (!inHand && !$('#panel').classList.contains('on')) await walk(650);
  if (!stale()) pickUp(k);
}

export function leave(): void {
  const was = app.opened; app.visit++; hidePanel(); light(false); aim(null);
  if (was) $(was === 'settings' ? '#tools' : was === 'folder' ? '#folder' : '#go-' + was)?.focus({ preventScroll: true });
}

/** `quiet` is for going straight on to something else. */
export function standUp(quiet = false): void { if (computerOpen()) closeComputer(quiet); }
function stoodUp(quiet: boolean): void {
  room?.pause(false); const v = ++app.visit; if (quiet) return; aim('computer');
  void walk(900).then(() => { if (v !== app.visit) return; aim(null); $('#go-computer')?.focus({ preventScroll: true }); const { got } = app.store.data; if (got.has('computer') && !got.has('safe')) say(t('say.safePower')); });
}

/* ---------- Project files ---------- */
let page = -1, backTo = 'shelf';
export function openProject(i: number, back = 'shelf'): void {
  const v = ++app.visit; light(false); aim('shelf');
  if (isSealed(i, app.store.data)) { sfx('paper'); return show('shelf', 'kraft', sealedView(i)); }
  const wasOpen = paperOpen(); backTo = back; page = i; hidePanel(); room?.pullBox(i);
  void walk(wasOpen ? 0 : 900).then(() => { if (v === app.visit) { count('project', i + 1); showPaper(i); } });
}
export function closePaper(): void {
  hidePaper(); room?.pullBox(-1); page = -1; void examine(backTo);
}
export function turnPage(by: 1 | -1): void {
  const n = app.c.projects.length; let i = page; do i = (i + by + n) % n; while (isSealed(i, app.store.data));
  page = i; room?.pullBox(i); count('project', i + 1); showPaper(i);
}

