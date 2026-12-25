/* A project as a typewritten page. It types itself the first time, and is finished after that. */
import { app, calm } from './app.ts';
import { $, cover } from './dom.ts';
import { typed } from './i18n.ts';
import { projectSheet } from './sheets.ts';
import { sfx } from './sound.ts';

const MS_PER_LETTER = 11, STARTS_AFTER = 650;
let finish: (() => void) | null = null;

export const paperOpen = (): boolean => $('#paper').classList.contains('on');
export const isTyping = (): boolean => finish !== null;
export const finishTyping = (): void => finish?.();
export function hidePaper(): void { finish?.(); $('#paper').classList.remove('on'); cover(null); }

export function showPaper(i: number): void {
  const p = app.c.projects[i]!, sheet = $('#sheet'), paper = $('#paper'), { read } = app.store.data, first = !read.has(i); finish?.();
  sheet.innerHTML = projectSheet(p, i, false);
  sheet.style.animation = 'none'; void sheet.offsetWidth; sheet.style.animation = ''; // plays the arrival again
  paper.classList.add('on'); cover('paper'); $('#say').classList.remove('on'); paper.scrollTop = 0; paper.focus({ preventScroll: true });
  read.add(i); app.store.save();
  if (first && !calm()) typeOut(sheet);
}

function typeOut(sheet: HTMLElement): void {
  const letters: HTMLElement[] = [], nodes: Text[] = [], walk = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT, n => n.parentElement!.closest('figure') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while (walk.nextNode()) nodes.push(walk.currentNode as Text);
  for (const n of nodes) {
    const line = document.createDocumentFragment();
    for (const c of typed(n.data, app.lang)) { const e = document.createElement('i'); e.textContent = c; if (c !== ' ' && Math.random() < .12) e.className = 'u'; line.append(e); letters.push(e); }
    n.replaceWith(line);
  }
  let done = 0, ticks = 0, frame = 0, last = performance.now() + STARTS_AFTER;
  finish = () => { cancelAnimationFrame(frame); for (const e of letters) e.classList.add('t'); finish = null; };
  const go = (now: number) => {
    if (now > last) { const to = Math.min(letters.length, done + Math.max(1, Math.round((now - last) / MS_PER_LETTER))); last = now; while (done < to) letters[done++]!.classList.add('t'); if (++ticks % 5 === 0) sfx('key'); }
    if (done < letters.length) frame = requestAnimationFrame(go); else finish?.();
  };
  frame = requestAnimationFrame(go);
}
