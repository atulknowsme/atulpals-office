/* Looking closer: enlarges part of the picture, and never shows anything outside it. No 3D code here. */
export const MAX_ZOOM = 2.6;
interface Look { by: number; /** Left and top edge, in screen widths and heights of the enlarged picture */ x: number; y: number }
const within = (v: number, max: number) => Math.max(0, Math.min(max, v));

export function createZoom() {
  const want: Look = { by: 1, x: 0, y: 0 }, now: Look = { ...want };
  return {
    now: (): Look => ({ ...now }),
    /** `px` and `py` are the place to keep still, from 0 to 1 across the screen */
    by(factor: number, px: number, py: number) {
      const to = Math.max(1, Math.min(MAX_ZOOM, want.by * factor));
      want.x = within((want.x + px) / want.by * to - px, to - 1); want.y = within((want.y + py) / want.by * to - py, to - 1); want.by = to;
    },
    /** Moves the enlarged picture. Says whether there was anything to move. */
    slide(dx: number, dy: number): boolean { if (want.by === 1) return false; want.x = within(want.x + dx, want.by - 1); want.y = within(want.y + dy, want.by - 1); return true; },
    reset() { want.by = 1; want.x = want.y = 0; },
    animate(k: number) { for (const n of ['by', 'x', 'y'] as const) { now[n] += (want[n] - now[n]) * k; if (Math.abs(want[n] - now[n]) < .0005) now[n] = want[n]; } }
  };
}
