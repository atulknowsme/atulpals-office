/* How much detail the room draws, and how Auto decides. No 3D code here. */
import type { Graphics } from './state.ts';

export interface Level { pixelRatio: number; shadowSize: number; reflections: boolean; dust: boolean; rain: number }
export type LevelName = 'low' | 'high';
export interface Device { memory?: number; cores?: number; touch: boolean; saveData: boolean }

const SLOW = 1000 / 40, WINDOW = 3000, FLOOR = .7;
/** Below 5 pictures a second the room feels broken rather than slow. */
const HOPELESS = 200;
/** One gap this long means the tab was hidden or the computer slept. Two in a row mean the computer is that slow. */
const GAP = 400;

export const levels = (ratio: number): { low: Level; high: Level } => ({
  low: { pixelRatio: Math.min(ratio, 1), shadowSize: 1024, reflections: false, dust: false, rain: 40 },
  high: { pixelRatio: Math.min(ratio, 2), shadowSize: 2048, reflections: true, dust: true, rain: 110 }
});

/** A first guess from what the browser reports. Unknown devices start high, because Auto will measure. */
export const firstLevel = (d: Device): LevelName => d.saveData || (d.memory ?? 8) <= 4 || (d.touch && (d.cores ?? 8) <= 4) ? 'low' : 'high';

/** Watches real frame times. It only ever steps down, so the picture never flips back and forth. */
export function createAuto(first: LevelName, ratio: number): { frame(ms: number): Level | null; /** Even the lightest picture is too slow to move */ hopeless(): boolean } {
  const all = levels(ratio); let now = { ...all[first] }, time = 0, frames = 0, gaps = 0, blurred = first === 'low', hopeless = false;
  return {
    hopeless: () => hopeless,
    frame(ms) {
      gaps = ms > GAP ? gaps + 1 : 0; if (gaps === 1) return null;
      time += ms; frames++;
      if (time < WINDOW) return null;
      const average = time / frames; time = frames = 0;
      if (average <= SLOW) return null;
      if (average > HOPELESS) {
        if (!now.reflections && now.pixelRatio <= FLOOR) { hopeless = true; return null; }
        now = { ...all.low, pixelRatio: Math.min(FLOOR, ratio) }; return { ...now };
      }
      if (now.reflections && blurred) now = { ...all.low, pixelRatio: Math.min(now.pixelRatio, 1) };
      else if (now.pixelRatio <= FLOOR) { if (!now.reflections) return null; now = { ...all.low, pixelRatio: FLOOR }; }
      else { now = { ...now, pixelRatio: Math.max(FLOOR, now.pixelRatio * .8) }; blurred = true; }
      return { ...now };
    }
  };
}

/** Joins the visitor's choice with Auto. A chosen level is never overridden. */
export function createGraphics(d: Device, ratio: number, apply: (l: Level, name: LevelName) => void, onHopeless: () => void = () => {}): { choose(g: Graphics): void; frame(ms: number): void } {
  let auto: ReturnType<typeof createAuto> | null = null;
  return {
    choose(g) { const name = g === 'auto' ? firstLevel(d) : g; auto = g === 'auto' ? createAuto(name, ratio) : null; apply(levels(ratio)[name], name); },
    frame(ms) { const l = auto?.frame(ms); if (l) apply(l, l.reflections ? 'high' : 'low'); else if (auto?.hopeless()) { auto = null; onHopeless(); } }
  };
}
