/* The three clues that are solved by hand: the board, the books and the safe. */
import { app, calm } from './app.ts';
import { $, $$, escaped, note } from './dom.ts';
import { t } from './i18n.ts';
import { find, openProject } from './office.ts';
import { show } from './panel.ts';
import { safeCode } from './rules.ts';
import { sfx } from './sound.ts';
import { BOOKS } from './state.ts';
import { bookPage, VIEWS } from './views.ts';

let tries = 0, left: number | null = null, digits = '';
/** A fresh start each time something is picked up. */
export function resetClue(): void { tries = 0; left = null; digits = ''; }
const message = (text: string, bad = false) => { $('#msg').innerHTML = note(text, bad); };

/* ---------- Board: tie each problem to its fix ---------- */
export function pickProblem(i: number, b: Element): void {
  if (app.store.data.pinned.has(i)) return;
  for (const x of $$('#match .sel')) x.classList.remove('sel');
  b.classList.add('sel'); left = i; $('#msg').innerHTML = '';
}
export function tieTo(i: number): void {
  const { pinned, open } = app.store.data, { projects } = escaped(app.c), { name } = projects[i]!; if (pinned.has(i)) return;
  if (left === null) return message(t('board.pickLeft'), true);
  if (left !== i) return message(++tries > 1 ? t('board.wrongHint', { fix: projects[left]!.fix! }) : t('board.wrong'), true);
  left = null; pinned.add(i); open.add(i); app.store.save(); drawStrings(); message(t('board.right', { name })); sfx('pin'); setTimeout(sfx, 500, 'crack');
  if (pinned.size === 3) find('board'); // at once, so leaving early cannot lose it
  const v = ++app.visit; setTimeout(() => { if (v === app.visit) openProject(i, 'board'); }, calm() ? 300 : 1300);
}
export function drawStrings(): void {
  const m = $('#match'); if (!m) return;
  $('svg', m).innerHTML = [...app.store.data.pinned].map(i => {
    const l = $('#l' + i), r = $('#r' + i); l.className = r.className = 'index tied';
    const x1 = l.offsetLeft + l.offsetWidth - 7, y1 = l.offsetTop + l.offsetHeight / 2, x2 = r.offsetLeft + 7, y2 = r.offsetTop + r.offsetHeight / 2;
    return `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + 14} ${x2} ${y2}" fill="none" stroke="#d3142f" stroke-width="4"/><circle cx="${x1}" cy="${y1}" r="7" fill="#d3142f"/><circle cx="${x2}" cy="${y2}" r="7" fill="#d3142f"/>`;
  }).join('');
}

/* ---------- Books: each one hides a digit ---------- */
export function pullBook(i: number, b: Element): void {
  const { books } = app.store.data;
  books.add(i); app.store.save(); b.classList.add('out'); b.lastElementChild!.textContent = app.store.data.digits[i]!; $('#bookp').innerHTML = bookPage(escaped(app.c).books[i]!, i); sfx('book');
  if (books.size === app.c.books.length) find('books');
}

/* ---------- Safe ---------- */
export function pressKey(k: string): void {
  if (app.store.data.got.has('safe')) return; sfx('beep');
  digits = k === 'clear' ? '' : (digits.length >= BOOKS ? '' : digits) + k; $('#code').textContent = digits.padEnd(BOOKS, '·'); if (digits.length < BOOKS) return;
  if (digits !== safeCode(app.store.data)) { message(t(++tries > 1 ? 'safe.wrongHint' : 'safe.wrong'), true); return sfx('wrong'); }
  app.store.data.finished = Date.now(); message(t('safe.open')); sfx('safe'); find('safe');
  const v = app.visit; setTimeout(() => { if (v === app.visit) show('safe', 'letter', VIEWS.safe!()); }, calm() ? 0 : 1800);
}
