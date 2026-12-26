/* The 3D office. It reads the saved progress every frame, and reports clicks through onPick. */
import { calm } from '../app.ts';
import type { Content } from '../content/index.ts';
import { lens, POWER, SIZE } from '../lens.ts';
import type { Level } from '../quality.ts';
import { shapesInOrder } from '../rules.ts';
import type { Store } from '../state.ts';
import { createCamera, type SpotName } from './camera.ts';
import { createKit } from './kit.ts';
import { buildObjects } from './objects.ts';
import { createPointer } from './pointer.ts';
import { buildWeather } from './weather.ts';

export type { SpotName } from './camera.ts';
export interface Room {
  setLevel(l: Level): void;
  /** Walks to an object, or back to the middle of the room */
  aim(k: SpotName | null): void;
  /** Slides one project box out of the shelf; -1 puts it back */
  pullBox(i: number): void;
  /** Switches the lamp to ultraviolet */
  ultraviolet(on: boolean): void;
  /** Stops drawing while something covers the whole room */
  pause(on: boolean): void;
  /** More than 1 looks closer, less steps back */
  zoom(factor: number): void;
  whereIs(k: string): [number, number] | null;
}
interface Options { store: Store; content: Content; level: Level; onPick(k: string | null): void; onLost(): void; /** Milliseconds since the last frame */ onFrame(ms: number): void }

/** Text painted on objects cannot change later, so its typefaces must be here first. */
async function fontsReady(content: Content) {
  const text = content.name + content.projects.map(p => p.name).join('') + content.career.flat().join(''), faces = ['"Abril Fatface"', '"Special Elite"', 'VT323', 'Caveat', '"Rozha One"', '"Tiro Devanagari Hindi"', 'Mukta', 'Kalam'];
  await Promise.race([Promise.allSettled(faces.map(f => document.fonts.load(`${f === 'Caveat' ? 700 : 400} 40px ${f}`, text))), new Promise(r => setTimeout(r, 4000))]);
}

export async function buildRoom(canvas: HTMLCanvasElement, o: Options): Promise<Room> {
  const kit = createKit(canvas), { R, S } = kit; // throws where 3D cannot start
  await fontsReady(o.content);
  const camera = createCamera(R), objects = buildObjects(kit, o.content, shapesInOrder(o.content, o.store.data)), weather = buildWeather(kit), pointer = createPointer(kit, canvas, camera, o.store.data, o.onPick);
  let sharp = true, paused = false, uv = false, pulled = -1, count = 0, last = performance.now();

  function setLevel(l: Level) {
    R.setPixelRatio(l.pixelRatio); camera.size();
    const s = objects.spot.shadow; if (s.mapSize.x !== l.shadowSize) { s.mapSize.set(l.shadowSize, l.shadowSize); s.map?.dispose(); s.map = null; R.shadowMap.needsUpdate = true; }
    sharp = l.reflections; S.environment = l.reflections ? kit.environment : null;
    weather.setLevel(l.rain, l.dust);
  }
  setLevel(o.level);
  // Prepares every material in the background. Without this the first picture freezes the page for seconds.
  camera.animate(1); await Promise.race([R.compileAsync(S, camera.cam), new Promise(r => setTimeout(r, 10_000))]); last = performance.now();

  canvas.addEventListener('webglcontextlost', () => { R.setAnimationLoop(null); o.onLost(); });
  R.setAnimationLoop(now => {
    const ms = now - last; last = now; if (paused) return;
    count++; o.onFrame(ms);
    const dt = Math.min(.2, Math.max(0, ms / 1000)), k = calm() ? 1 : 1 - Math.exp(-dt * 4.2);
    camera.animate(k);
    objects.animate({ now, dt, k, count, uv, flash: weather.flash(), at: camera.at(), pulled, data: o.store.data });
    if (!calm()) weather.animate(now, dt, objects.lamplight);
    pointer.animate(now);
    if (count % 6 === 1) R.shadowMap.needsUpdate = true;
    // The glass is drawn first, in a corner that the whole picture then covers. Low graphics enlarge the finished picture instead.
    const g = lens(), ratio = R.getPixelRatio(), { picture } = g ?? {}, wide = picture?.canvas.width ?? 0;
    if (g && sharp) {
      camera.through(g.x, g.y, SIZE, POWER); R.setScissorTest(true); R.setViewport(0, 0, SIZE, SIZE); R.setScissor(0, 0, SIZE, SIZE); R.render(S, camera.cam);
      const px = SIZE * ratio; picture!.drawImage(canvas, 0, canvas.height - px, px, px, 0, 0, wide, wide);
      R.setScissorTest(false); R.setViewport(0, 0, innerWidth, innerHeight); camera.restore();
    }
    R.render(S, camera.cam);
    if (g && !sharp) { const px = SIZE / POWER * ratio; picture!.fillRect(0, 0, wide, wide); picture!.drawImage(canvas, g.x * ratio - px / 2, g.y * ratio - px / 2, px, px, 0, 0, wide, wide); }
  });
  return { setLevel, aim: camera.aim, pullBox: i => { pulled = i; }, ultraviolet: on => { uv = on; }, pause: on => { paused = on; }, zoom: f => camera.zoom.by(f, .5, .5), whereIs: pointer.whereIs };
}
