import { expect, test } from 'vitest';
import { CLUES, createStore, KEY } from '../../src/state.ts';

const memory = (start: Record<string, string> = {}): Storage => {
  const m = new Map(Object.entries(start));
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: k => void m.delete(k), clear: () => m.clear(), key: i => [...m.keys()][i] ?? null, get length() { return m.size; } };
};
const broken = (): Storage => ({ ...memory(), getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); }, removeItem: () => { throw new Error('blocked'); } });

test('a clue counts as new only once', () => {
  const s = createStore(memory());
  expect(s.solve('phone')).toBe(true);
  expect(s.solve('phone')).toBe(false);
});

test('progress is there on the next visit', () => {
  const box = memory(), s = createStore(box);
  s.solve('phone'); s.solve('cat'); s.data.settings.graphics = 'low'; s.save();
  const again = createStore(box);
  expect([...again.data.got]).toEqual(['phone', 'cat']);
  expect(again.data.settings.graphics).toBe('low');
});

test.each(['{not json', '[]', 'null', '{"got":7,"settings":"x","snake":"many"}'])('damaged save %s starts a new game', bad => {
  const s = createStore(memory({ [KEY]: bad }));
  expect(s.data.got.size).toBe(0);
  expect(s.data.snake).toBe(0);
  expect(s.data.settings).toEqual({ graphics: 'auto', sound: false, lessMotion: false });
});

test.each([['full or blocked', broken()], ['missing', null]])('the case can be finished with storage %s', (_n, box) => {
  const s = createStore(box);
  for (const c of CLUES) expect(s.solve(c)).toBe(true);
  expect(s.data.got.size).toBe(7);
  expect(() => s.reset()).not.toThrow();
  expect(s.data.got.size).toBe(0);
});

test('starting over keeps the chosen settings', () => {
  const s = createStore(memory());
  s.data.settings.graphics = 'high'; s.solve('phone'); s.reset();
  expect(s.data.got.size).toBe(0);
  expect(s.data.settings.graphics).toBe('high');
});

test('a case keeps its safe code between visits, and starting over changes it', () => {
  const box = memory(), s = createStore(box); s.save(); const { digits, order } = s.data;
  expect(createStore(box).data).toMatchObject({ digits, order });
  const later = new Set(Array.from({ length: 20 }, () => { s.reset(); return s.data.digits + s.data.order; })); expect(later.size).toBeGreaterThan(15);
});
test.each([['1234', '0012'], ['12', '0123'], ['1123', '0123'], ['0123', '0123'], ['abcd', '3210']])('a damaged code %s %s is replaced', (digits, order) => {
  const p = createStore(memory({ [KEY]: JSON.stringify({ digits, order }) })).data; expect(p.digits + p.order).not.toBe(digits + order); expect(p.digits).toMatch(/^[1-9]{4}$/);
});
