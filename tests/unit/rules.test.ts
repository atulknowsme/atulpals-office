import { expect, test } from 'vitest';
import { content } from '../../src/content/index.ts';
import { isPassword, isSealed, nextHint, safeCode } from '../../src/rules.ts';
import { createStore } from '../../src/state.ts';

test('the safe opens with 274 in both languages', () => {
  expect(safeCode(content.en)).toBe('274');
  expect(safeCode(content.hi)).toBe('274');
});

test('only the first three projects start sealed', () => {
  const p = createStore(null).data;
  expect([0, 1, 2, 3, 4, 5].map(i => isSealed(i, p))).toEqual([true, true, true, false, false, false]);
  p.open.add(1);
  expect(isSealed(1, p)).toBe(false);
});

test('the cat hints at the next step, in order', () => {
  const s = createStore(null), p = s.data, seen = [nextHint(p)];
  p.pinned = new Set([0, 1, 2]); seen.push(nextHint(p));
  s.solve('lamp'); seen.push(nextHint(p));
  s.solve('computer'); seen.push(nextHint(p));
  p.books = new Set([0, 1, 2]); seen.push(nextHint(p));
  s.solve('safe'); seen.push(nextHint(p));
  expect(seen).toEqual(['board', 'lamp', 'computer', 'books', 'safe', 'closed']);
});

test.each([['pixel', true], [' PIXEL ', true], ['पिक्सेल', true], ['', false], ['  ', false], ['cat', false]])('password %j: %s', (w, ok) => expect(isPassword(w)).toBe(ok));
