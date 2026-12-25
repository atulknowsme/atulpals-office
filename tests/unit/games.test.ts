import { expect, test } from 'vitest';
import { BUGS, dayNumber, makeBoard, nextStreak, reveal, SIDE } from '../../src/games/sweeper-rules.ts';
import { FIELD, newCable, stepCable, type Cable } from '../../src/games/snake-rules.ts';

test('the same day deals the same board, with ten bugs', () => {
  const a = makeBoard(20000), b = makeBoard(20000);
  expect([...a.bugs]).toEqual([...b.bugs]);
  expect(a.bugs.size).toBe(BUGS);
  expect([...makeBoard(20001).bugs]).not.toEqual([...a.bugs]);
});

test('an empty square opens its neighbours', () => {
  const b = makeBoard(5);
  expect(reveal(b, b.start)).toBe('safe');
  expect(b.open.size).toBeGreaterThan(3);
  expect([...b.open].some(i => b.bugs.has(i))).toBe(false);
});

test('clearing all 71 safe squares wins', () => {
  const b = makeBoard(5); let last = '';
  for (let i = 0; i < SIDE * SIDE; i++) if (!b.bugs.has(i) && !b.open.has(i)) last = reveal(b, i);
  expect(b.open.size).toBe(71);
  expect(last).toBe('won');
});

test('touching a bug loses, and a flagged square cannot be opened', () => {
  const b = makeBoard(5), bug = [...b.bugs][0]!;
  b.flags.add(bug);
  expect(reveal(b, bug)).toBe('safe');
  b.flags.delete(bug);
  expect(reveal(b, bug)).toBe('bug');
});

test('days are counted by the local calendar', () => {
  expect(dayNumber(new Date(2026, 11, 26, 0, 1)) - dayNumber(new Date(2026, 11, 25, 23, 59))).toBe(1);
  expect(dayNumber(new Date(2026, 11, 25, 0, 1))).toBe(dayNumber(new Date(2026, 11, 25, 23, 59)));
});

test.each([['the next day adds one', 11, { last: 11, streak: 4 }], ['the same day changes nothing', 10, { last: 10, streak: 3 }], ['a gap starts again', 13, { last: 13, streak: 1 }], ['a clock set back changes nothing', 8, { last: 10, streak: 3 }]])('streak: %s', (_n, today, want) =>
  expect(nextStreak({ last: 10, streak: 3 }, today)).toEqual(want));

const cable = (over: Partial<Cable> = {}): Cable => ({ body: [[6, 9], [5, 9], [4, 9]], dir: [1, 0], food: [0, 0], ...over });
test('the cable moves, and cannot turn back into itself', () => {
  const c = cable();
  expect(stepCable(c, [-1, 0])).toBe('moved');
  expect(c.body[0]).toEqual([7, 9]);
  expect(c.body).toHaveLength(3);
});
test('eating a packet grows it by one and places a new packet off the cable', () => {
  const c = cable({ food: [7, 9] });
  expect(stepCable(c, [1, 0])).toBe('ate');
  expect(c.body).toHaveLength(4);
  expect(c.body).not.toContainEqual(c.food);
});
test('walls and its own body crash it', () => {
  expect(stepCable(cable({ body: [[FIELD - 1, 0], [FIELD - 2, 0]] }), [1, 0])).toBe('crashed');
  expect(stepCable(cable({ body: [[5, 5], [5, 6], [6, 6], [6, 5], [6, 4]], dir: [0, -1] }), [1, 0])).toBe('crashed');
});
test('it may follow into the square its tail is leaving', () =>
  expect(stepCable(cable({ body: [[5, 5], [5, 6], [6, 6], [6, 5]], dir: [0, -1] }), [1, 0])).toBe('moved'));
test('a new cable starts with its packet somewhere free', () => { const c = newCable(); expect(c.body).not.toContainEqual(c.food); });
