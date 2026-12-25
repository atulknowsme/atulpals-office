/* Cable Run, on screen. The rules are in snake-rules.ts. */
import { app } from '../app.ts';
import { $, $$ } from '../dom.ts';
import { t } from '../i18n.ts';
import { FIELD, newCable, stepCable, type Cable, type Spot } from './snake-rules.ts';

const CELL = 20, SWIPE = 22;
const KEYS: Record<string, Spot> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
/** Each packet makes the cable a little faster. */
const pace = (score: number) => Math.max(62, 135 - score * 3);

/** `live` says whether this window is in front; the game pauses when it is not. */
export function cableRun(el: HTMLElement, live: () => boolean): void {
  let c: Cable = newCable(), turns: Spot[] = [], on = false, dead = false, score = 0, since = 0, last = 0;
  const pad = (d: string, name: string, sign: string) => `<button class="key" data-d="${d}" aria-label="${t('snake.' + name)}">${sign}</button>`;
  el.innerHTML = `<div class="stat"><span id="cScore"></span><span id="cBest"></span></div><canvas id="snake" width="${FIELD * CELL}" height="${FIELD * CELL}" role="img" aria-label="${t('snake.label')}"></canvas><div class="dpad"><i></i>${pad('0,-1', 'up', '▲')}<i></i>${pad('-1,0', 'left', '◀')}${pad('0,1', 'down', '▼')}${pad('1,0', 'right', '▶')}</div><p id="cMsg" role="status" style="margin:8px 0"></p><button class="key" id="cGo">${t('snake.start')}</button>`;
  const cv = $<HTMLCanvasElement>('#snake', el), g = cv.getContext('2d')!, say = (m: string) => { $('#cMsg', el).textContent = m; };

  function draw(): void {
    g.fillStyle = '#10231d'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#17332a';
    for (let i = 0; i < FIELD * FIELD; i++) if ((i % FIELD + (i / FIELD | 0)) % 2) g.fillRect(i % FIELD * CELL, (i / FIELD | 0) * CELL, CELL, CELL);
    const [fx, fy] = c.food; g.fillStyle = '#e2c078'; g.fillRect(fx * CELL + 3, fy * CELL + 5, 14, 11); g.strokeStyle = '#7a4a10'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(fx * CELL + 3, fy * CELL + 5); g.lineTo(fx * CELL + 10, fy * CELL + 11); g.lineTo(fx * CELL + 17, fy * CELL + 5); g.stroke();
    g.lineCap = g.lineJoin = 'round'; g.strokeStyle = dead ? '#8a8a8a' : '#e5394f'; g.lineWidth = 12; g.beginPath(); c.body.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * CELL + 10, y * CELL + 10)); g.stroke();
    const [hx, hy] = c.body[0]!, [dx, dy] = c.dir; g.fillStyle = '#f0ede2'; g.fillRect(hx * CELL + 3, hy * CELL + 3, 14, 14); g.fillStyle = '#222'; g.fillRect(hx * CELL + 6 + dx * 2, hy * CELL + 6 + dy * 2, 3, 7); g.fillRect(hx * CELL + 11 + dx * 2, hy * CELL + 6 + dy * 2, 3, 7);
    $('#cScore', el).textContent = t('snake.score', { n: score }); $('#cBest', el).textContent = t('snake.best', { n: app.store.data.snake }); $('#cGo', el).textContent = t(on ? 'snake.pause' : dead ? 'snake.again' : 'snake.start');
  }
  function step(): void {
    const r = stepCable(c, turns.shift() ?? c.dir); if (r === 'ate') score++; if (r !== 'crashed') return;
    on = false; dead = true; const best = score > app.store.data.snake; if (best) { app.store.data.snake = score; app.store.save(); }
    say(t(best ? 'snake.newBest' : 'snake.over', { n: score }));
  }
  function toggle(): void { if (dead) { c = newCable(); turns = []; score = 0; dead = false; } on = !on; say(t(on ? 'snake.go' : 'snake.paused')); draw(); }
  function turn(d: Spot): void { if (!on) toggle(); const p = turns.at(-1) ?? c.dir; if ((d[0] !== -p[0] || d[1] !== -p[1]) && turns.length < 3) turns.push(d); }

  function loop(now: number): void {
    if (!el.isConnected) return;
    if (on && !live()) { on = false; say(t('snake.paused')); draw(); }
    const dt = Math.min(100, now - last); last = now; if (on && (since += dt) > pace(score)) { since = 0; step(); draw(); }
    requestAnimationFrame(loop);
  }
  function onKey(e: KeyboardEvent): void {
    if (!el.isConnected) return removeEventListener('keydown', onKey); if (!live()) return;
    const d = KEYS[e.key]; if (d) { e.preventDefault(); turn(d); } else if (e.key === ' ' && (e.target as Element).tagName !== 'BUTTON') { e.preventDefault(); toggle(); }
  }
  addEventListener('keydown', onKey); $('#cGo', el).onclick = toggle;
  for (const b of $$('[data-d]', el)) b.onclick = () => turn(b.dataset.d!.split(',').map(Number) as Spot);
  let from: Spot | null = null;
  cv.onpointerdown = e => { from = [e.clientX, e.clientY]; cv.setPointerCapture(e.pointerId); };
  cv.onpointermove = e => { if (!from) return; const x = e.clientX - from[0], y = e.clientY - from[1]; if (Math.max(Math.abs(x), Math.abs(y)) > SWIPE) { turn(Math.abs(x) > Math.abs(y) ? [Math.sign(x), 0] : [0, Math.sign(y)]); from = [e.clientX, e.clientY]; } };
  cv.onpointerup = cv.onpointercancel = () => { from = null; };
  draw(); say(t('snake.how')); requestAnimationFrame(loop);
}
