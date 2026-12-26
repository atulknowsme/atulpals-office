/* Pointing, clicking and dragging, with the name tags and glints that help a visitor find things. */
import type * as Three from 'three';
import { calm } from '../app.ts';
import { nameOf } from '../names.ts';
import type { Progress } from '../state.ts';
import type { Camera } from './camera.ts';
import type { Kit } from './kit.ts';

const playing = () => document.body.classList.contains('play');
/** Where a glint sits on each object. */
const GLINT: Record<string, [number, number, number]> = {
  phone: [2.8, 0.56, 1.0],
  board: [-3.05, 4.0, -2.75],
  books: [-4.62, 1.42, -0.72],
  lamp: [-2.5, 1.78, 0.3],
  cat: [4.78, 2.2, -0.95],
  computer: [1.3, 1.85, 0.35],
  safe: [5.0, 0.95, -0.35],
  letter: [4.4, 0.12, 0.75],
  shelf: [-3.75, 4.4, -2.1]
};

export function createPointer({ T, S, hot, tex }: Kit, cv: HTMLCanvasElement, camera: Camera, data: Progress, onPick: (k: string | null) => void) {
  const { cam } = camera,
    ray = new T.Raycaster(),
    pt = new T.Vector2(),
    bb = new T.Box3(),
    tv = new T.Vector3();
  const fingers = new Map<number, PointerEvent>();
  let down: { x: number; y: number; pan: number; moved: number; lastX: number; lastY: number } | null = null,
    spread = 0,
    over: Three.Object3D | null = null,
    tagged: string | null = null;

  function hit(e: PointerEvent): Three.Object3D | null {
    pt.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    ray.setFromCamera(pt, cam);
    let o: Three.Object3D | null = ray.intersectObjects(hot, true)[0]?.object ?? null;
    while (o && !o.userData.k) o = o.parent;
    return o;
  }
  /** Warms up the object under the pointer. Shared materials are copied first, so only this object changes. */
  const tint = (g: Three.Object3D | null, on: boolean) =>
    g?.traverse(o => {
      if (!(o instanceof T.Mesh) || !('emissive' in o.material)) return;
      if (!o.userData.own) {
        o.material = o.material.clone();
        o.userData.own = true;
      }
      o.material.emissive.set(on ? '#1f160a' : '#000');
    });
  function hover(g: Three.Object3D | null) {
    if (g === over) return;
    tint(over, false);
    over = g;
    tint(g, true);
    cv.classList.toggle('hit', !!g);
  }

  /** How far apart two fingers are, and the point between them */
  function pinch() {
    const [a, b] = [...fingers.values()] as [PointerEvent, PointerEvent];
    return { apart: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 };
  }
  cv.addEventListener(
    'wheel',
    e => {
      if (!playing()) return;
      e.preventDefault();
      // Mice send lines or large steps; a pinch on a trackpad sends small ones with ctrlKey
      const step = e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? 6 : 1);
      camera.zoom.by(Math.exp(-Math.max(-150, Math.min(150, step)) * 0.0018), e.clientX / innerWidth, e.clientY / innerHeight);
    },
    { passive: false }
  );

  cv.addEventListener('pointerleave', () => hover(null));
  cv.addEventListener('pointercancel', e => {
    fingers.delete(e.pointerId);
    down = null;
    hover(null);
  });
  cv.addEventListener('pointerdown', e => {
    fingers.set(e.pointerId, e);
    // A second finger starts a pinch, which must not end as a tap
    if (fingers.size > 1) {
      down = null;
      spread = pinch().apart;
      return;
    }
    down = { x: e.clientX, y: e.clientY, pan: camera.pan(), moved: 0, lastX: e.clientX, lastY: e.clientY };
  });
  cv.addEventListener('pointermove', e => {
    camera.lean((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    if (!playing()) return;
    if (fingers.has(e.pointerId)) fingers.set(e.pointerId, e);
    if (fingers.size > 1) {
      const { apart, x, y } = pinch();
      if (spread) camera.zoom.by(apart / spread, x / innerWidth, y / innerHeight);
      spread = apart;
      return hover(null);
    }
    if (down && e.buttons) {
      const d = e.clientX - down.x;
      down.moved = Math.max(down.moved, Math.hypot(d, e.clientY - down.y));
      if (!camera.zoom.slide((down.lastX - e.clientX) / innerWidth, (down.lastY - e.clientY) / innerHeight)) camera.panTo(down.pan - d * 0.012);
      down.lastX = e.clientX;
      down.lastY = e.clientY;
    }
    hover(hit(e));
  });
  cv.addEventListener('pointerup', e => {
    fingers.delete(e.pointerId);
    const d = down;
    down = null;
    if (!playing() || !d || d.moved > 8) return;
    const k: string | null = hit(e)?.userData.k ?? null;
    if (e.pointerType !== 'mouse') hover(null);
    onPick(k);
  });

  const topOf = (g: Three.Object3D) => {
    bb.setFromObject(g);
    return tv.set((bb.min.x + bb.max.x) / 2, bb.max.y, (bb.min.z + bb.max.z) / 2);
  };
  const tag = document.querySelector<HTMLElement>('#tag')!;
  function label() {
    const k: string | undefined = over?.userData.k;
    if (!over || !k || k === camera.at() || camera.at() === 'glass' || document.querySelector('.on:is(#pc,#paper)')) {
      tag.classList.remove('on');
      tagged = null;
      return;
    }
    if (tagged !== k) {
      tagged = k;
      tag.textContent = nameOf(k);
      tag.classList.add('on');
    }
    topOf(over).project(cam);
    const w = tag.offsetWidth / 2 + 8;
    tag.style.left = Math.max(w, Math.min(innerWidth - w, ((tv.x + 1) / 2) * innerWidth)) + 'px';
    tag.style.top = Math.max(118, ((1 - tv.y) / 2) * innerHeight - 6) + 'px';
  }

  const star = tex(128, 128, c => {
    c.translate(64, 64);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 60);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.12, '#ffe9b8cc');
    g.addColorStop(0.35, '#ffd58a22');
    g.addColorStop(1, '#ffd58a00');
    c.fillStyle = g;
    c.fillRect(-64, -64, 128, 128);
    c.fillStyle = '#fff';
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.moveTo(0, -58);
      c.quadraticCurveTo(2, -4, 6, 0);
      c.lineTo(-6, 0);
      c.quadraticCurveTo(-2, -4, 0, -58);
      c.fill();
    }
  });
  const glints = Object.entries(GLINT).map(([k, p], i) => {
    const s = new T.Sprite(new T.SpriteMaterial({ map: star, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: T.AdditiveBlending }));
    s.position.set(...p);
    S.add(s);
    return { s, k, i };
  });
  const wantsLook = (k: string) => k === 'letter' || (k === 'shelf' ? !data.read.size : !(data.got as Set<string>).has(k));

  return {
    whereIs(k: string): [number, number] | null {
      const g = hot.find(h => h.userData.k === k);
      if (!g) return null;
      topOf(g);
      tv.y = (bb.min.y + bb.max.y) / 2;
      tv.project(cam);
      return [((tv.x + 1) / 2) * innerWidth, ((1 - tv.y) / 2) * innerHeight];
    },
    animate(now: number) {
      label();
      const free = !camera.at() && playing();
      for (const { s, k, i } of glints) {
        const a = calm() ? 0.5 : (now / 6300 + i * 0.37) % 1,
          v = calm() ? 0.5 : a < 0.2 ? Math.sin((a / 0.2) * Math.PI) : 0;
        s.material.opacity = free && wantsLook(k) ? v : 0;
        s.scale.setScalar(0.3 + v * 0.5);
        s.material.rotation = calm() ? 0 : a * 2.2;
      }
    }
  };
}
