/* The magnifying glass in the visitor's hand. It enlarges the room and every page over it. Mouse only. */
import { $ } from './dom.ts';

/** Width of the glass, and how much it enlarges */
export const SIZE = 84, POWER = 1.7;
export interface Lens { x: number; y: number; picture: CanvasRenderingContext2D }
/** Left out of the copy: the room is drawn separately, the computer has its own arrow, the rest would only be in the way. */
const SKIP = new Set(['room', 'film', 'pc', 'tag', 'lens']), SCROLLS = ['#panel', '#paper', '#nav'];
const TYPING = 'textarea,input:not([type=radio],[type=checkbox])', FINDS = 'a,button,summary,label,#sheet';
let now: Lens | null = null;
/** Where the glass is, or null while it is put away. The room asks on every frame. */
export const lens = (): Lens | null => now;

/** A copy of the page's styles, for the copy of the page inside the glass. */
function styles(): CSSStyleSheet {
  const all = [...document.styleSheets].flatMap(s => { try { return [...s.cssRules].map(r => r.cssText); } catch { return []; } }), sheet = new CSSStyleSheet();
  sheet.replaceSync(all.filter(r => !r.startsWith('@font-face')).join('\n') + '\n*{transition:none!important;animation:none!important;cursor:none!important;pointer-events:none!important}'); return sheet;
}

export function bindLens(): void {
  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || !('adoptedStyleSheets' in document)) return;
  const el = document.createElement('div'); el.id = 'lens'; el.style.setProperty('--size', SIZE + 'px'); el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="glass"><canvas></canvas><div class="over"></div></div><img src="/img/glass.webp" alt="" draggable="false">';
  const canvas = $<HTMLCanvasElement>('canvas', el), place = $('.over', el), picture = canvas.getContext('2d')!; canvas.width = canvas.height = SIZE * Math.min(2, devicePixelRatio);
  // The copy lives in a closed box of its own, so nothing else on the page can mistake it for the original
  const box = place.attachShadow({ mode: 'closed' }), copy = document.createElement('body'); box.adoptedStyleSheets = [styles()]; box.append(copy); document.body.append(el);
  Object.assign(el, { copy }); // for the browser tests
  let stale = true, timer = 0;

  function scrolls(): void { for (const q of SCROLLS) { const from = $(q), to = $(q, copy); if (from && to && (to.scrollTop !== from.scrollTop || to.scrollLeft !== from.scrollLeft)) to.scrollTo(from.scrollLeft, from.scrollTop); } }
  function refresh(): void {
    if (!now || !stale) return; stale = false; copy.className = document.body.className; copy.style.cssText = `position:absolute;left:0;top:0;width:${innerWidth}px;height:${innerHeight}px;background:none;transform-origin:0 0;transform:${copy.style.transform}`;
    copy.replaceChildren(...[...document.body.children].filter(e => !SKIP.has(e.id) && e.tagName !== 'SCRIPT').map(e => e.cloneNode(true)));
    const typed = document.querySelectorAll<HTMLInputElement>('input,textarea'); copy.querySelectorAll<HTMLInputElement>('input,textarea').forEach(c => { const o = [...typed].find(t => t.id === c.id && t.name === c.name && t.defaultValue === c.defaultValue); if (o) { c.value = o.value; c.checked = o.checked; } });
    scrolls();
  }
  /** Copying a long page costs a little, so changes are gathered first. */
  const later = () => { stale = true; clearTimeout(timer); timer = window.setTimeout(refresh, 90); };
  new MutationObserver(seen => { if (now && $('#pc').classList.contains('on')) putAway(); if (seen.some(m => { const n = m.target as Element; return !el.contains(n) && n !== document.documentElement && !(n.id === 'tag' || n.id === 'room' || n.parentElement?.id === 'tag'); })) later(); })
    .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'aria-expanded', 'data-skin'] });
  document.addEventListener('scroll', () => { if (now) scrolls(); }, true); document.addEventListener('input', later); addEventListener('resize', later);

  function putAway(): void { now = null; document.documentElement.classList.remove('lens'); }
  document.addEventListener('pointermove', e => {
    const at = e.target as Element;
    if (e.pointerType !== 'mouse' || document.body.classList.contains('flat') || $('#pc').classList.contains('on') || at.closest(TYPING)) return putAway();
    const first = !now; now = { x: e.clientX, y: e.clientY, picture }; if (first) { document.documentElement.classList.add('lens'); refresh(); }
    el.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`; copy.style.transform = `translate(${SIZE / 2 - POWER * e.clientX}px,${SIZE / 2 - POWER * e.clientY}px) scale(${POWER})`;
    el.classList.toggle('lit', at.id === 'room' ? at.classList.contains('hit') : !!at.closest(FINDS));
  });
  document.documentElement.addEventListener('pointerleave', putAway); addEventListener('blur', putAway); document.addEventListener('keydown', e => { if (e.key === 'Tab') putAway(); });
}
