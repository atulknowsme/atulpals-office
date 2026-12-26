import { expect, test } from 'vitest';
import { content } from '../../src/content/index.ts';
import { isPassword, isSealed, nextHint, safeCode, shapesInOrder } from '../../src/rules.ts';
import { createStore } from '../../src/state.ts';

test('the wall and the books together open the safe', () => {
  const p = createStore(null).data; p.digits = '7429'; p.order = '2013';
  expect(shapesInOrder(content.en, p)).toEqual(['■', '▲', '●', '◆']); expect(safeCode(p)).toBe('2749');
});
test('every new case has its own code', () => {
  const codes = Array.from({ length: 60 }, () => createStore(null).data), all = new Set(codes.map(safeCode));
  expect(all.size).toBeGreaterThan(45); expect(new Set(codes.map(p => p.order)).size).toBeGreaterThan(8);
  for (const p of codes) { expect(p.digits).toMatch(/^[1-9]{4}$/); expect(new Set(p.digits).size).toBe(4); expect([...p.order].sort().join('')).toBe('0123'); }
});
test('every project starts sealed', () => {
  const p = createStore(null).data; expect(content.en.projects.map((_x, i) => isSealed(i, p))).toEqual([true, true, true]);
  p.open.add(1); expect(isSealed(1, p)).toBe(false);
});

test('the cat hints at the next step, in order', () => {
  const s = createStore(null), p = s.data, seen = [nextHint(p)];
  p.pinned = new Set([0, 1, 2]); seen.push(nextHint(p));
  s.solve('lamp'); seen.push(nextHint(p));
  s.solve('computer'); seen.push(nextHint(p));
  p.books = new Set([0, 1, 2]); expect(nextHint(p)).toBe('books'); p.books.add(3); seen.push(nextHint(p));
  s.solve('safe'); seen.push(nextHint(p));
  expect(seen).toEqual(['board', 'lamp', 'computer', 'books', 'safe', 'closed']);
});

test.each([['pixel', true], [' PIXEL ', true], ['पिक्सेल', true], ['', false], ['  ', false], ['cat', false]])('password %j: %s', (w, ok) => expect(isPassword(w)).toBe(ok));
