export const SIDE = 9, BUGS = 10;
export interface Board { bugs: Set<number>; open: Set<number>; flags: Set<number>; /** An empty square near the middle, opened first */ start: number }

/** Local calendar day, so a new board arrives at the visitor's midnight. */
export const dayNumber = (d: Date): number => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);

const random = (seed: number) => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function near(i: number): number[] {
  const x = i % SIDE, y = i / SIDE | 0, out: number[] = [];
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if ((a || b) && x + a >= 0 && x + a < SIDE && y + b >= 0 && y + b < SIDE) out.push(i + a + b * SIDE);
  return out;
}
export const count = (b: Pick<Board, 'bugs'>, i: number): number => near(i).filter(j => b.bugs.has(j)).length;

export function makeBoard(seed: number): Board {
  const r = random(seed * 7919), fromMiddle = (i: number) => Math.hypot(i % SIDE - 4, (i / SIDE | 0) - 4);
  for (;;) {
    const bugs = new Set<number>(); while (bugs.size < BUGS) bugs.add(r() * SIDE * SIDE | 0);
    const empty = [...Array(SIDE * SIDE).keys()].filter(i => !bugs.has(i) && !count({ bugs }, i)).sort((a, b) => fromMiddle(a) - fromMiddle(b));
    if (empty.length) return { bugs, open: new Set(), flags: new Set(), start: empty[0]! };
  }
}

export function reveal(b: Board, i: number): 'safe' | 'bug' | 'won' {
  if (b.open.has(i) || b.flags.has(i)) return 'safe';
  if (b.bugs.has(i)) { b.open.add(i); return 'bug'; }
  const todo = [i];
  while (todo.length) { const c = todo.pop()!; if (b.open.has(c)) continue; b.open.add(c); b.flags.delete(c); if (!count(b, c)) todo.push(...near(c)); }
  return b.open.size === SIDE * SIDE - BUGS ? 'won' : 'safe';
}

export const nextStreak = (s: { last: number; streak: number }, today: number): { last: number; streak: number } =>
  today <= s.last ? { last: s.last, streak: s.streak } : { last: today, streak: today === s.last + 1 ? s.streak + 1 : 1 };
