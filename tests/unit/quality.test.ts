import { expect, test } from 'vitest';
import { createAuto, createGraphics, firstLevel, levels, type Level } from '../../src/quality.ts';

const run = (a: { frame(ms: number): Level | null }, ms: number, seconds: number) => { const out: Level[] = []; for (let s = 0; s < seconds * 1000; s += ms) { const l = a.frame(ms); if (l) out.push(l); } return out; };

test.each([
  ['data saving on', { memory: 8, cores: 8, touch: false, saveData: true }, 'low'], ['4 GB of memory', { memory: 4, cores: 8, touch: false, saveData: false }, 'low'],
  ['a phone with 4 cores', { cores: 4, touch: true, saveData: false }, 'low'], ['a laptop with 4 cores', { memory: 8, cores: 4, touch: false, saveData: false }, 'high'],
  ['nothing reported', { touch: false, saveData: false }, 'high'], ['a strong phone', { memory: 8, cores: 8, touch: true, saveData: false }, 'high']
] as const)('%s starts on the right level', (_n, d, want) => expect(firstLevel(d)).toBe(want));

test('low is lighter than high in every way', () => {
  const { low, high } = levels(3);
  expect(high.pixelRatio).toBe(2); expect(low.pixelRatio).toBe(1);
  expect([low.shadowSize, high.shadowSize, low.rain, high.rain]).toEqual([1024, 2048, 40, 110]);
  expect([low.reflections, low.dust, high.reflections, high.dust]).toEqual([false, false, true, true]);
  expect(levels(1).high.pixelRatio).toBe(1);
});

test('Auto leaves a smooth room alone', () => expect(run(createAuto('high', 2), 16, 30)).toEqual([]));
test('Auto gives up sharpness first, then switches to low, and stops at 0.7', () => {
  const steps = run(createAuto('high', 2), 40, 40);
  expect(steps[0]).toMatchObject({ pixelRatio: 1.6, reflections: true });
  expect(steps[1]).toMatchObject({ reflections: false, shadowSize: 1024 });
  expect(steps.at(-1)!.pixelRatio).toBeCloseTo(.7);
  expect(steps.length).toBeLessThan(6);
});
test('Auto waits for three slow seconds', () => { const a = createAuto('high', 2); expect(run(a, 40, 2.8)).toEqual([]); expect(run(a, 40, 1)).toHaveLength(1); });
test('one slow frame or time in a hidden tab changes nothing', () => {
  const a = createAuto('high', 2), all: unknown[] = [];
  for (let i = 0; i < 1000; i++) all.push(a.frame(i % 180 === 0 ? 350 : i % 333 === 0 ? 60_000 : 16));
  expect(all.filter(Boolean)).toEqual([]);
});
test('Auto never climbs back after a step down', () => { const a = createAuto('high', 2); run(a, 40, 3.2); expect(run(a, 10, 60)).toEqual([]); });

test('a level the visitor chose is never changed by slow frames', () => {
  const seen: string[] = [], g = createGraphics({ touch: false, saveData: false }, 2, (_l, name) => seen.push(name));
  g.choose('high'); run({ frame: ms => (g.frame(ms), null) }, 60, 20);
  expect(seen).toEqual(['high']);
  g.choose('low'); g.choose('auto'); run({ frame: ms => (g.frame(ms), null) }, 60, 20);
  expect(seen.slice(1, 3)).toEqual(['low', 'high']);
  expect(seen.at(-1)).toBe('low');
});

const device = { touch: false, saveData: false };
test('a very slow computer goes straight to low, then to the still picture', () => {
  for (const ms of [240, 700, 2500]) {
    const seen: string[] = [], g = createGraphics(device, 2, (_l, name) => seen.push(name), () => seen.push('still'));
    g.choose('auto'); run({ frame: ms => (g.frame(ms), null) }, ms, 25); expect(seen, `${ms} ms a frame`).toEqual(['high', 'low', 'still']);
  }
});
test('a slow but usable computer keeps its moving room', () => {
  const seen: string[] = [], g = createGraphics(device, 2, () => {}, () => seen.push('still')); g.choose('auto'); run({ frame: ms => (g.frame(ms), null) }, 90, 60); expect(seen).toEqual([]);
});
test('a chosen level is kept even on a very slow computer', () => {
  const seen: string[] = [], g = createGraphics(device, 2, (_l, name) => seen.push(name), () => seen.push('still')); g.choose('high'); run({ frame: ms => (g.frame(ms), null) }, 900, 60); expect(seen).toEqual(['high']);
});
