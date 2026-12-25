/* What each object says when the visitor holds it. Every function returns the inside of the panel. */
import { app } from './app.ts';
import { esc, link } from './dom.ts';
import { PAW, REEL, SEAL } from './art.ts';
import type { Book, Row } from './content/index.ts';
import { pathInLang, t } from './i18n.ts';
import { isSealed, nextHint } from './rules.ts';
import { CLUES, type Clue } from './state.ts';

/** The object each panel looks like; the style sheet draws it. */
export const SKIN: Record<string, string> = { phone: 'machine', board: 'cork', books: 'shelfbook', lamp: 'ink', cat: 'form', safe: 'steel', shelf: 'drawer', folder: 'manila' };
const data = () => app.store.data;
const first = () => app.c.name.split(' ')[0]!;
export const here = (path: string): string => pathInLang('/' + path, app.lang);

const facts = (rows: readonly Row[]) => `<ul class="facts">${rows.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ul>`;
const contact = () => `<p><a href="mailto:${app.c.email}">${app.c.email}</a><br>${app.c.social.filter(s => s.url).map(s => link([s.name, s.url])).join('<br>')}</p>`;

/* ---------- The case file: one page for each solved clue ---------- */
const PAGE: Record<Clue, () => string> = {
  phone: () => `<p><b>${app.c.name}</b>, ${app.c.role.toLowerCase()}.</p><p>“${app.c.intro}”</p>`,
  board: () => `<div class="boxes">${app.c.projects.slice(0, 3).map((p, i) => `<button data-p="${i}">${p.name}</button>`).join('')}</div>`,
  books: () => facts(app.c.books.map(b => [b.title, `${b.skills}. ${b.used}`])),
  lamp: () => facts(app.c.career.map(([when, what, where]) => [`${when}: ${what}`, where])),
  computer: () => facts(app.c.how),
  cat: () => `<ul class="facts">${app.c.cat.facts.slice(0, Math.max(1, data().fact)).map(f => `<li>${f}</li>`).join('')}</ul>`,
  safe: () => `<p>${app.c.next.want}</p>${contact()}`
};
export const caseFile = (): string => `<div class="pages">${CLUES.map(k => data().got.has(k)
  ? `<details><summary>${t('title.' + k)}</summary><div>${PAGE[k]()}</div></details>`
  : `<button class="blank" data-go="${k}"><span>${t('file.blank')}</span>${t('try.' + k)}</button>`).join('')}</div>`;

/* ---------- Panels ---------- */
export const bookPage = (b: Book): string => `<div class="leaf" style="--c:${b.colour}"><h3>${b.title}</h3><p>${b.skills}.</p><p>${b.used}</p><p class="stamp">${b.shape} ${b.digit}</p></div>`;

function ending(): string {
  const p = data(), s = Math.max(1, Math.round((p.finished - p.started) / 1000));
  return `<div class="closed">${t('ending.closed')}</div><h2>${t('ending.title')}</h2><p class="hand">${app.c.next.note}</p><p>${t('ending.looking', { want: app.c.next.want })}</p>${contact()}<p class="hand by">${first()}</p>${SEAL}<p class="tally">${t('ending.tally', { n: p.got.size, min: Math.floor(s / 60), sec: s % 60 })}</p><div class="row"><button data-go="letter">${t('ending.write')}</button><a class="btn tape" href="${here('resume/')}">${t('ending.resume')}</a><button data-go="computer" class="tape">${t('ending.play')}</button></div>`;
}

export const VIEWS: Record<string, () => string> = {
  phone: () => `<h2>${t('phone.title')}</h2><svg class="cassette" viewBox="0 0 320 110" aria-hidden="true"><rect x="2" y="2" width="316" height="106" rx="9" fill="#0b0a09"/><rect x="22" y="12" width="276" height="26" rx="3" fill="#e9dfc4"/><text x="34" y="31" font-family="Special Elite,Tiro Devanagari Hindi,monospace" font-size="16" fill="#2a2018">${t('phone.tape')}</text><rect x="70" y="46" width="180" height="50" rx="25" fill="#2c2420"/><path d="M103 88H217" stroke="#5b4031" stroke-width="5"/><g transform="translate(103 71)">${REEL}</g><g transform="translate(217 71)">${REEL}</g></svg><div class="strip"><p>${t('phone.first', { name: app.c.name, role: app.c.role.toLowerCase(), intro: app.c.intro })}</p></div><p class="etch">${t('phone.then')}</p><div class="strip two"><p>${t('phone.second')}</p></div>`,
  board() {
    const done = data().pinned.size === 3, P = app.c.projects;
    return `<div class="index head"><h2>${t('board.title')}</h2><p>${t(done ? 'board.done' : 'board.todo')}</p></div><div id="match"><svg aria-hidden="true"></svg>${[2, 0, 1].map((r, i) => `<button class="index" id="l${i}" data-l="${i}">${P[i]!.need}</button><button class="index" id="r${r}" data-r="${r}">${P[r]!.fix}</button>`).join('')}</div><div id="msg" role="status"></div>${done ? `<button data-go="lamp">${t('board.toLamp')}</button>` : ''}`;
  },
  books() {
    const seen = data().books, last = [...seen].at(-1);
    return `<h2>${t('books.title')}</h2><p class="etch">${t('books.lead')}</p><div class="spines">${app.c.books.map((b, i) => `<button id="b${i}" data-book="${i}" style="--c:${b.colour}" class="${seen.has(i) ? 'out' : ''}"><big>${b.shape}</big><span>${b.title}</span><big>${seen.has(i) ? b.digit : '·'}</big></button>`).join('')}</div><div id="bookp">${last === undefined ? '' : bookPage(app.c.books[last]!)}</div>`;
  },
  lamp: () => `<h2>${t('lamp.title')}</h2><ol>${app.c.career.map(([when, what, where]) => `<li><b>${when}</b><span>${what}<small>${where}</small></span></li>`).join('')}</ol><p>${t('lamp.order')}</p><p class="shapes">${app.c.order.join(' ')}</p><button data-off="1">${t('lamp.off')}</button>`,
  /** Shows the fact the visitor has just earned: `fact` counts them. */
  cat() {
    const F = app.c.cat.facts, fact = F[(Math.max(1, data().fact) - 1) % F.length]!;
    return `<h2>${t('cat.title')}</h2><dl><dt>${t('cat.name')}</dt><dd>${t('cat.nameIs', { name: app.c.cat.name })}</dd><dt>${t('cat.job')}</dt><dd>${t('cat.jobIs')}</dd><dt>${t('cat.knows', { name: first() })}</dt><dd class="say">${fact}</dd><dt>${t('cat.signed')}</dt><dd class="sign">${PAW}</dd></dl><p class="pencil">${t('cat.hint.' + nextHint(data()), { order: app.c.order.join(' ') })}</p><button data-go="cat">${t('cat.again')}</button>`;
  },
  safe() {
    if (data().got.has('safe')) return ending();
    if (!data().got.has('computer')) return `<h2>${t('safe.noPower')}</h2><div id="code" class="dead">···</div><p class="etch">${t('safe.noPowerText')}</p><button data-go="computer">${t('safe.toPc')}</button>`;
    return `<h2>${t('safe.title')}</h2><div id="code" aria-live="polite">···</div><div id="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'clear', 0].map(n => `<button id="k${n}" data-k="${n}">${n === 'clear' ? t('safe.clear') : n}</button>`).join('')}</div><div id="msg" role="status"></div>`;
  },
  shelf: () => `<h2>${t('shelf.title')}</h2><p class="etch">${t('shelf.lead')}</p><div class="boxes">${app.c.projects.map((p, i) => {
    const sealed = isSealed(i, data()), read = data().read.has(i);
    return `<button data-p="${i}" class="${sealed ? 'sealed' : read ? 'read' : ''}"><small>${t('shelf.no', { n: i + 1 })}</small><span>${p.name}</span>${sealed ? `${SEAL}<em>${t('shelf.sealed')}</em>` : read ? `<em>${t('shelf.read')}</em>` : ''}</button>`;
  }).join('')}</div>`,
  folder: () => `<h2>${t('file.title')}</h2><p>${t('file.found', { n: data().got.size })}${data().got.size < 7 ? ' ' + t('file.pick') : ''}</p>${caseFile()}<div class="row"><button data-go="shelf">${t('shelf.title')}</button><button data-go="letter">${t('letter.title')}</button></div>`
};

export const sealedView = (i: number): string => `<div class="plate"><small>${t('shelf.no', { n: i + 1 })}</small><h2>${esc(app.c.projects[i]!.name)}</h2></div>${SEAL}<p>${t('shelf.sealText')}</p><div class="row"><button data-go="board">${t('shelf.solve')}</button><button class="tape" data-force="${i}">${t('shelf.force')}</button><button class="tape" data-go="shelf">${t('shelf.back')}</button></div>`;
