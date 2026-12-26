/* Starts the office and turns clicks and keys into moves. */
import './fonts.css';
import './textures.css';
import './style.css';
import { app } from './app.ts';
import { drawStrings, pickProblem, pressKey, pullBook, tieTo } from './clues.ts';
import { content } from './content/index.ts';
import { count, countVisit } from './count.ts';
import { bindComputer, computerOpen, escapeComputer } from './desktop.ts';
import { $ } from './dom.ts';
import { dayNumber } from './games/sweeper-rules.ts';
import { langFromPath, pathInLang, setLang, t } from './i18n.ts';
import { bindLens } from './lens.ts';
import { copyLetter, loadDraft, whenLetterEnds } from './letter.ts';
import { applySettings, closePaper, examine, leave, loadRoom, nav, openProject, standUp, turnPage, zoom } from './office.ts';
import { say } from './panel.ts';
import { listen } from './phone.ts';
import { finishTyping, isTyping, paperOpen } from './paper.ts';
import { applySound, sfx } from './sound.ts';

app.lang = langFromPath(location.pathname); app.c = content[app.lang];
await setLang(app.lang);
loadDraft(); applySettings(); nav(); welcomeBack(); offerHindi(); bindComputer(); countVisit(); bindLens();
whenLetterEnds(r => { if (r.kind !== 'fix') count(r.kind === 'sent' ? 'letter-sent' : 'letter-backup'); if (r.kind === 'sent') { sfx('paper'); setTimeout(sfx, 450, 'pin'); } });

function welcomeBack(): void {
  const { got, sweep } = app.store.data; if (!got.size) return; const closed = got.has('safe');
  $('#start').textContent = closed ? t('intro.look') : t('intro.continue', { n: got.size });
  $('#lead').textContent = t(!closed ? 'intro.back' : sweep.last === dayNumber(new Date()) ? 'intro.closedDone' : 'intro.closedNew');
  $('#direct').hidden = !got.has('computer');
}
/** One small note, once, for browsers set to Hindi. Nobody is sent to another page. */
function offerHindi(): void {
  const { data } = app.store; if (app.lang !== 'en' || data.offered || !__LANGS__.includes('hi') || !/^hi\b/i.test(navigator.languages[0] ?? navigator.language)) return;
  data.offered = true; app.store.save();
  const row = document.createElement('p'); row.id = 'offer';
  row.innerHTML = `<a class="btn card" lang="hi" href="${pathInLang(location.pathname, 'hi')}">${t('settings.offer')}</a><button class="tape" id="stay">${t('settings.offerClose')}</button>`; $('#intro').append(row);
  $('#stay').onclick = () => row.remove();
}
function begin(): void { applySound(); document.body.classList.add('play'); app.store.data.started ||= Date.now(); app.store.save(); nav(); }

let pressed: EventTarget | null = null;
addEventListener('pointerdown', e => { pressed = e.target; }, true);
document.addEventListener('click', e => {
  // Beside the panel, a full click puts it down. A drag that only ends there does not.
  const at = e.target as Element; if (at.closest('a[href$="resume/"]')) count('resume');
  if (at.id === 'panel') { if (pressed === at) leave(); return; }
  if (at.closest('#sheet')) { if (!at.closest('a')) finishTyping(); return; }
  const b = at.closest('button'); if (!b) return; const d = b.dataset;
  switch (b.id) {
    case 'start': begin(); return say(t(document.body.classList.contains('flat') ? $('#room').dataset.still ? 'say.still' : 'say.no3d' : app.store.data.got.size ? 'say.welcome' : matchMedia('(pointer:coarse)').matches ? 'say.startTouch' : 'say.startMouse'));
    case 'direct': begin(); return void examine('computer');
    case 'tools': return void examine('settings');
    case 'folder': return void examine('folder');
    case 'close': return leave();
    case 'pclose': return closePaper();
    case 'prev': return turnPage(-1);
    case 'nextp': return turnPage(1);
  }
  if (d.call) return listen();
  if (d.letter === 'copy') return void copyLetter();
  if (d.go) { standUp(true); return void examine(d.go); }
  if (d.p) { standUp(true); return openProject(+d.p, app.opened === 'folder' ? 'folder' : 'shelf'); }
  if (d.force) { app.store.data.open.add(+d.force); app.store.save(); sfx('crack'); return openProject(+d.force); }
  if (d.off) { sfx('click'); return leave(); }
  if (d.l) return pickProblem(+d.l, b);
  if (d.r) return tieTo(+d.r);
  if (d.book) return pullBook(+d.book, b);
  if (d.k) pressKey(d.k);
});

addEventListener('keydown', e => { if (e.key === 'Tab') document.body.classList.add('keys'); }, true);
addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);
addEventListener('keydown', e => {
  if (computerOpen()) { if (e.key === 'Escape') escapeComputer(); return; }
  if (paperOpen()) {
    if (e.key === 'Escape') closePaper(); else if (e.key === 'ArrowRight') turnPage(1); else if (e.key === 'ArrowLeft') turnPage(-1);
    else if (isTyping() && !['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) { e.preventDefault(); finishTyping(); }
    return;
  }
  if (e.key === 'Escape' && app.opened) leave();
  if (document.body.classList.contains('play') && !(e.target as Element).closest?.('input,textarea') && !e.ctrlKey && !e.metaKey) { if (e.key === '+' || e.key === '=') zoom(1.25); if (e.key === '-') zoom(.8); }
  if (app.opened === 'safe' && /^\d$/.test(e.key)) $('#k' + e.key)?.click();
});
addEventListener('resize', drawStrings);

document.body.classList.add('ready');
await loadRoom();
