/* Where the visitor stands and looks. */
import { PerspectiveCamera, Vector3, type WebGLRenderer } from 'three';

import { createZoom } from './zoom.ts';

type View = [x: number, y: number, z: number, lookX: number, lookY: number, lookZ: number];
const SPOTS = {
  board: [-1.2, 2.8, 1.4, -1.45, 2.9, -3], shelf: [-4.7, 3.3, 1.7, -5.1, 3.25, -2.6], computer: [.65, 1.7, 3.4, .6, 1.05, 0], glass: [.62, 1.27, 1.25, .6, 1.27, .3],
  phone: [2.4, 1.5, 3.0, 2.55, .3, .95], letter: [3.95, 2.5, 3.1, 3.95, 0, .95], books: [-4.5, 1.2, 2, -4.75, .7, -1.2], lamp: [-2.3, 1.7, 3.6, -2.7, 1, 0],
  wall: [1.45, 3.1, 2.1, 1.58, 3.2, -3], safe: [4.35, 1.4, 3.2, 4.6, .85, -1], cat: [4.4, 2.6, 1.4, 4.65, 2.3, -1.3]
} satisfies Record<string, View>;
export type SpotName = keyof typeof SPOTS;
export type Camera = ReturnType<typeof createCamera>;

export function createCamera(R: WebGLRenderer) {
  const cam = new PerspectiveCamera(42, 1, .1, 60), pos = new Vector3(), look = new Vector3(), wp = new Vector3(), wl = new Vector3();
  let at: SpotName | null = null, pan = 0, mx = 0, my = 0; const zoom = createZoom();

  function goal() {
    const play = document.body.classList.contains('play');
    if (at) {
      const s: View = SPOTS[at] as View, wide = innerWidth > 640, flat = at === 'glass' || at === 'lamp';
      // On a wide screen the object moves left, to leave room for the panel
      const aside = wide && !flat ? .62 * Math.min(1, 1.6 / cam.aspect + .3) * (Math.abs(s[2] - s[5]) > 4 ? 1.35 : 1) : 0, back = cam.aspect < .9 && !flat ? 1.35 : 1;
      wl.set(s[3] + aside, s[4] - (wide || flat ? 0 : .7), s[5]); wp.set(s[0] + aside, s[1], s[5] + (s[2] - s[5]) * back);
    } else {
      wp.set(pan + mx * .5 + (play ? 0 : -1), 2.6 - my * .25, 8.9 + (play ? 0 : .2)); wl.set(pan * 1.05 + mx * .15 + (play ? 0 : -1), 1.95, -1);
    }
  }
  function size() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < .9 ? 50 : 42; cam.updateProjectionMatrix(); }
  addEventListener('resize', size); size(); goal(); pos.copy(wp); look.copy(wl);

  return {
    cam, size, zoom,
    at: () => at,
    aim(k: SpotName | null) { at = k; zoom.reset(); },
    pan: () => pan,
    panTo(x: number) { const limit = cam.aspect > 1.5 ? 1 : 5; if (!at) pan = Math.max(-limit, Math.min(limit, x)); },
    /** The view leans a little toward the pointer. Both values run from -1 to 1. */
    lean(x: number, y: number) { const { by } = zoom.now(); mx = x / by; my = y / by; },
    /** Points the camera at the small round part of the picture that the magnifying glass covers. `restore` undoes it. */
    through(x: number, y: number, size: number, power: number) { const { by, x: ox, y: oy } = zoom.now(), W = innerWidth, H = innerHeight; cam.setViewOffset(W * by * power, H * by * power, (ox * W + x) * power - size / 2, (oy * H + y) * power - size / 2, size, size); },
    restore() { const { by, x, y } = zoom.now(), W = innerWidth, H = innerHeight; if (by > 1) cam.setViewOffset(W * by, H * by, W * x, H * y, W, H); else cam.clearViewOffset(); },
    /** Moves the camera the share `k` of the way to where it is going. */
    animate(k: number) { goal(); pos.lerp(wp, k); look.lerp(wl, k); cam.position.copy(pos); cam.lookAt(look);
      const was = zoom.now().by; zoom.animate(k); if (was > 1 || zoom.now().by > 1) this.restore();
    }
  };
}
