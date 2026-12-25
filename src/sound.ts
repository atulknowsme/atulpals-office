/* Room sounds, all made in the browser. Silent until the visitor turns them on. */
import { app } from './app.ts';

let AC: AudioContext | null = null, master: GainNode | null = null;
const soundOn = () => AC?.state === 'running' && app.store.data.settings.sound;
function noise(sec: number) { const b = AC!.createBuffer(1, AC!.sampleRate * sec, AC!.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
interface Hiss { at?: number; len?: number; type?: BiquadFilterType; f?: number; q?: number; gain?: number; to?: number }
let white: AudioBuffer | undefined;
function hiss({ at = 0, len = .1, type = 'bandpass', f = 1000, q = 1, gain = .2, to = f }: Hiss) {
  const s = AC!.createBufferSource(), l = AC!.createBiquadFilter(), g = AC!.createGain(), t = AC!.currentTime + at; s.buffer = white ??= noise(3);
  l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, t); l.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(l).connect(g).connect(master!); s.start(t, Math.random() * 2, len + .05); }
function tone(f: number, at: number, len: number, gain = .08, type: OscillatorType = 'sine') { const o = AC!.createOscillator(), g = AC!.createGain(), t = AC!.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(master!); o.start(t); o.stop(t + len + .02); }
const FX = {
  paper: () => { hiss({ len: .22, f: 2600, to: 5200, gain: .1 }); hiss({ at: .12, len: .18, f: 4200, to: 2200, gain: .06 }); },
  key: () => hiss({ len: .035, f: 2300 + Math.random() * 900, q: 2, gain: .16 }),
  click: () => { hiss({ len: .03, f: 1800, q: 4, gain: .35 }); hiss({ at: .05, len: .03, f: 1200, q: 4, gain: .2 }); },
  pin: () => { hiss({ len: .07, f: 420, q: 2, gain: .5 }); hiss({ at: .01, len: .02, f: 3000, gain: .15 }); },
  crack: () => { hiss({ len: .05, f: 2400, q: 1, gain: .5 }); hiss({ at: .05, len: .12, f: 1300, gain: .25 }); },
  book: () => { hiss({ len: .16, f: 220, q: 1, gain: .7 }); hiss({ at: .05, len: .25, f: 3000, gain: .05 }); },
  phone: () => { hiss({ len: .05, f: 900, q: 3, gain: .5 }); tone(440, .3, .5, .03); tone(350, .3, .5, .03); },
  beep: () => tone(880, 0, .09, .05, 'square'), wrong: () => { tone(196, 0, .16, .06, 'square'); tone(165, .16, .22, .06, 'square'); },
  safe: () => { hiss({ len: .08, f: 300, q: 3, gain: .9 }); for (let i = 0; i < 6; i++) hiss({ at: .25 + i * .09, len: .03, f: 1500, q: 6, gain: .25 }); hiss({ at: .95, len: .6, f: 140, q: 2, gain: .8 }); },
  boot: () => { tone(660, .2, .18, .05, 'square'); hiss({ at: .5, len: .5, f: 2000, q: 8, gain: .05 }); },
  purr: () => { for (let i = 0; i < 26; i++) hiss({ at: i * .045 + (i > 12 ? .25 : 0), len: .04, f: 110, q: 2, gain: .5 }); },
  thunder: () => { hiss({ at: .9, len: 3.4, type: 'lowpass', f: 160, to: 45, gain: .7 }); }
};
export type Sound = keyof typeof FX;
export const sfx = (n: Sound): void => { if (soundOn()) try { FX[n](); } catch { /* a missing sound never matters */ } };

/** Follows the saved setting. Call it from a click or key press, because browsers block sound before one. */
export function applySound(): void {
  if (!app.store.data.settings.sound) { void AC?.suspend(); return; }
  if (!AC) try {
    AC = new AudioContext(); master = AC.createGain(); master.gain.value = .7; master.connect(AC.destination);
    const r = AC.createBufferSource(), lo = AC.createBiquadFilter(), hi = AC.createBiquadFilter(), g = AC.createGain(); r.buffer = noise(4); r.loop = true; lo.type = 'lowpass'; lo.frequency.value = 1500; hi.type = 'highpass'; hi.frequency.value = 350; g.gain.value = .045; r.connect(lo).connect(hi).connect(g).connect(master); r.start();
    setInterval(() => { if (soundOn() && !document.hidden) hiss({ len: .025, f: 2600, q: 7, gain: .05 }); }, 1000);
    document.addEventListener('visibilitychange', () => { if (app.store.data.settings.sound) void (document.hidden ? AC!.suspend() : AC!.resume()); });
  } catch { AC = null; return; }
  void AC.resume();
}
