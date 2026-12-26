/* Progress, scores and settings, saved in the visitor's own browser when it allows that. */
export const CLUES = ['phone', 'board', 'books', 'lamp', 'computer', 'cat', 'safe'] as const;
export type Clue = typeof CLUES[number];
export const KEY = 'atul-office-1';

export type Graphics = 'auto' | 'low' | 'high';
export interface Settings { graphics: Graphics; sound: boolean; lessMotion: boolean }
export interface Progress {
  got: Set<Clue>; open: Set<number>; read: Set<number>; books: Set<number>; pinned: Set<number>;
  fact: number; started: number; finished: number; wall: string; snake: number; offered: boolean;
  /** The number in each book, and the order of the books on the wall. New for every case. */
  digits: string; order: string;
  sweep: { last: number; streak: number; wins: number }; settings: Settings;
}
export interface Store { data: Progress; solve(c: Clue): boolean; save(): void; reset(): void }

export const BOOKS = 4;
const shuffled = (s: string) => { const a = [...s]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!]; } return a.join(''); };
const newCode = () => ({ digits: shuffled('123456789').slice(0, BOOKS), order: shuffled('0123') });
const isCode = (p: Progress) => /^[1-9]{4}$/.test(p.digits) && new Set(p.digits).size === BOOKS && [...p.order].sort().join('') === '0123';

const fresh = (): Progress => ({
  ...newCode(),
  got: new Set(), open: new Set(), read: new Set(), books: new Set(), pinned: new Set(),
  fact: 0, started: 0, finished: 0, wall: '#0b7a75', snake: 0, offered: false,
  sweep: { last: 0, streak: 0, wins: 0 }, settings: { graphics: 'auto', sound: false, lessMotion: false }
});

/** Takes over saved values only where they have the shape the game expects. */
function merge(into: Record<string, unknown>, saved: unknown): void {
  if (typeof saved !== 'object' || saved === null) return;
  for (const [k, was] of Object.entries(into)) {
    const v = (saved as Record<string, unknown>)[k];
    if (was instanceof Set) { if (Array.isArray(v)) into[k] = new Set(v); }
    else if (typeof was === 'object' && was !== null) merge(was as Record<string, unknown>, v);
    else if (typeof v === typeof was) into[k] = v;
  }
}

export function createStore(storage: Storage | null): Store {
  const data = fresh();
  try { merge(data as unknown as Record<string, unknown>, JSON.parse(storage?.getItem(KEY) ?? '{}')); } catch { /* blocked or damaged: a new game */ }
  if (!isCode(data)) Object.assign(data, newCode());
  if (data.pinned.size === 3) data.got.add('board'); // saved between the last match and its clue
  const store: Store = {
    data,
    solve(c) { if (data.got.has(c)) return false; data.got.add(c); store.save(); return true; },
    save() { try { storage?.setItem(KEY, JSON.stringify(data, (_k, v) => v instanceof Set ? [...v] : v)); } catch { /* full or blocked: play on without saving */ } },
    reset() { Object.assign(data, fresh(), { settings: data.settings }); store.save(); }
  };
  return store;
}
