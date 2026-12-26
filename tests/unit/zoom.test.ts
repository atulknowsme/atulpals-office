import { expect, test } from 'vitest';
import { createZoom, MAX_ZOOM } from '../../src/room/zoom.ts';

/** Which part of the whole picture, from 0 to 1, is at this place on the screen */
const under = (z: ReturnType<typeof createZoom>, x: number, y: number) => { const { by, x: ox, y: oy } = z.now(); return [(ox + x) / by, (oy + y) / by]; };
test('what is under the pointer stays there while zooming', () => {
  const z = createZoom(), before = under(z, .7, .3); z.by(1.6, .7, .3); z.animate(1); expect(z.now().by).toBeCloseTo(1.6);
  under(z, .7, .3).forEach((v, i) => expect(v).toBeCloseTo(before[i]!)); z.by(1.3, .2, .9); z.animate(1); expect(z.now().by).toBeCloseTo(2.08);
});
test('zooming has a limit both ways', () => {
  const z = createZoom(); for (let i = 0; i < 30; i++) z.by(1.5, .5, .5); z.animate(1); expect(z.now().by).toBe(MAX_ZOOM);
  for (let i = 0; i < 30; i++) z.by(.5, .1, .1); z.animate(1); expect(z.now()).toEqual({ by: 1, x: 0, y: 0 });
});
test('the view never leaves the picture, however far it is dragged', () => {
  const z = createZoom(); expect(z.slide(.3, .3)).toBe(false); z.by(2, .5, .5); expect(z.slide(-9, 9)).toBe(true); z.animate(1); expect(z.now()).toEqual({ by: 2, x: 0, y: 1 });
});
test('it moves smoothly, and walking away ends it', () => {
  const z = createZoom(); z.by(2, 1, 1); z.animate(.5); expect(z.now().by).toBeCloseTo(1.5); z.reset(); z.animate(1); expect(z.now()).toEqual({ by: 1, x: 0, y: 0 });
});
