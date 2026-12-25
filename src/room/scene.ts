/* The 3D office. It reads the saved progress every frame, and reports clicks through onPick. */
import { calm } from '../app.ts';
import type { Content } from '../content/index.ts';
import type { Level } from '../quality.ts';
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
  const camera = createCamera(R), objects = buildObjects(kit, o.content), weather = buildWeather(kit), pointer = createPointer(kit, canvas, camera, o.store.data, o.onPick);
  let paused = false, uv = false, pulled = -1, count = 0, last = performance.now();

  function setLevel(l: Level) {
    R.setPixelRatio(l.pixelRatio); camera.size();
    const s = objects.spot.shadow; if (s.mapSize.x !== l.shadowSize) { s.mapSize.set(l.shadowSize, l.shadowSize); s.map?.dispose(); s.map = null; R.shadowMap.needsUpdate = true; }
    S.environment = l.reflections ? kit.environment : null;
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
    R.render(S, camera.cam);
  });
  return { setLevel, aim: camera.aim, pullBox: i => { pulled = i; }, ultraviolet: on => { uv = on; }, pause: on => { paused = on; }, whereIs: pointer.whereIs };
}
