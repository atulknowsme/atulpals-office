/* Bug Sweeper, on screen. The rules are in sweeper-rules.ts. */
import { app } from '../app.ts';
import { $, $$ } from '../dom.ts';
import { t } from '../i18n.ts';
import { BUGS, count, dayNumber, makeBoard, nextStreak, reveal, SIDE, type Board } from './sweeper-rules.ts';

const COLOURS = ['', '#1637b8', '#1d6b34', '#b3142c', '#3b1b80', '#7a3b00', '#006a70', '#000', '#555'];
const HOLD = 420, today = () => dayNumber(new Date());

export function bugSweeper(el: HTMLElement): void {
  let b: Board, over: '' | 'won' | 'lost' = '', daily = true, flagging = false, began = 0, seconds = 0, at = 0;
  el.innerHTML = `<div class="stat"><span id="sLeft"></span><span id="sStreak"></span></div><div id="sweep" role="group" aria-label="${t('sweep.label')}">${Array.from({ length: SIDE * SIDE }, (_, i) => `<button data-c="${i}" tabindex="-1"></button>`).join('')}</div><p id="sMsg" role="status" style="margin:8px 0"></p><div class="row"><button class="key" id="sFlag" aria-pressed="false">${t('sweep.flagMode')}</button><button class="key" id="sDaily">${t('sweep.daily')}</button><button class="key" id="sRand">${t('sweep.random')}</button></div>`;
  const cells = $$('[data-c]', el), grid = $('#sweep', el);

  function deal(isDaily: boolean): void { daily = isDaily; b = makeBoard(daily ? today() : Math.random() * 1e6 | 0); over = ''; began = 0; at = b.start; reveal(b, at); draw(); }
  function dig(i: number): void {
    if (over) return; began ||= Date.now(); const r = reveal(b, i); if (r === 'safe') return;
    over = r === 'won' ? 'won' : 'lost'; seconds = Math.max(1, Math.round((Date.now() - began) / 1000));
    const s = app.store.data.sweep; if (over === 'won') s.wins++; if (daily) Object.assign(s, nextStreak(s, today())); app.store.save();
  }
  function flag(i: number): void { if (!over && !b.open.has(i) && !b.flags.delete(i)) b.flags.add(i); }
  function act(i: number, asFlag: boolean): void { at = i; if (asFlag) flag(i); else dig(i); draw(); }

  function draw(): void {
    cells.forEach((c, i) => {
      const open = b.open.has(i), bug = b.bugs.has(i), flagged = b.flags.has(i), n = open && !bug ? count(b, i) : 0;
      c.className = (open ? 'o ' : '') + (open && bug ? 'x' : ''); c.textContent = bug && over ? '✹' : flagged ? '⚑' : String(n || ''); c.style.color = flagged && !(bug && over) ? '#b3142c' : COLOURS[n]!; c.tabIndex = i === at ? 0 : -1;
      c.setAttribute('aria-label', t('sweep.cell', { row: (i / SIDE | 0) + 1, col: i % SIDE + 1, what: open ? bug ? t('sweep.bug') : n || t('sweep.empty') : t(flagged ? 'sweep.flagged' : 'sweep.closed') }));
    });
    const s = app.store.data.sweep;
    $('#sLeft', el).textContent = t('sweep.left', { n: BUGS - b.flags.size }); $('#sStreak', el).textContent = t('sweep.streak', { n: s.last >= today() - 1 ? s.streak : 0 });
    $('#sMsg', el).textContent = over === 'won' ? t(daily ? 'sweep.wonDaily' : 'sweep.won', { s: seconds }) : t(over ? 'sweep.lost' : daily ? 'sweep.goalDaily' : 'sweep.goal');
  }

  // Touch: tap to open, hold to flag. The click or menu that follows a hold is ignored.
  let held = 0, heldAt = 0; const cellOf = (e: Event) => (e.target as HTMLElement).dataset.c, afterHold = () => Date.now() - heldAt < 500;
  grid.addEventListener('click', e => { const c = cellOf(e); if (c !== undefined && !afterHold()) act(+c, flagging); });
  grid.addEventListener('contextmenu', e => { e.preventDefault(); clearTimeout(held); const c = cellOf(e); if (c !== undefined && !afterHold()) { heldAt = Date.now(); act(+c, true); } });
  grid.addEventListener('pointerdown', e => { const c = cellOf(e); if (e.pointerType !== 'mouse' && c !== undefined) held = window.setTimeout(() => { heldAt = Date.now(); act(+c, true); }, HOLD); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) grid.addEventListener(n, () => clearTimeout(held));
  grid.addEventListener('keydown', e => {
    if (e.key === 'f' || e.key === 'F') return act(at, true);
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIDE, ArrowDown: SIDE }[e.key]; if (!step) return; e.preventDefault();
    const to = at + step; if (to < 0 || to >= SIDE * SIDE || (Math.abs(step) === 1 && (to / SIDE | 0) !== (at / SIDE | 0))) return;
    cells[at]!.tabIndex = -1; at = to; cells[at]!.tabIndex = 0; cells[at]!.focus();
  });
  $('#sFlag', el).onclick = e => { flagging = !flagging; const f = e.currentTarget as HTMLElement; f.classList.toggle('on', flagging); f.setAttribute('aria-pressed', String(flagging)); };
  $('#sDaily', el).onclick = () => deal(true); $('#sRand', el).onclick = () => deal(false);
  deal(true);
}
