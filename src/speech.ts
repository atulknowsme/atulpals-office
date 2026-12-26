/* The voices on the phone: one recording for each language, made by scripts/make-call.py. */
import type { Lang } from './i18n.ts';

/** `fail` means nothing could be heard, so the visitor needs the words. */
interface Call { start(): void; end(): void; fail(): void }
/** How long a slow connection may take before the words are shown instead */
const PATIENCE = 10_000;
let line: HTMLAudioElement | null = null, watch: ReturnType<typeof setTimeout> | undefined;

export function playCall(lang: Lang, on: Call): void {
  hush(); const mine = line = new Audio(`/sound/call-${lang}.mp3`), live = (f: () => void) => () => { if (line === mine) f(); }, fail = live(() => { hush(); on.fail(); });
  mine.addEventListener('playing', live(() => { clearTimeout(watch); on.start(); }), { once: true });
  mine.addEventListener('ended', live(() => { hush(); on.end(); })); mine.addEventListener('error', fail);
  watch = setTimeout(fail, PATIENCE); mine.play().catch(fail);
}
/** Hangs up. */
export function hush(): void { clearTimeout(watch); const was = line; line = null; was?.pause(); }
