/* What every part of the office shares. */
import { content, type Content } from './content/index.ts';
import type { Lang } from './i18n.ts';
import { createStore, type Store } from './state.ts';

/** Some browsers throw as soon as storage is mentioned. */
export function storage(): Storage | null { try { return globalThis.localStorage ?? null; } catch { return null; } }

export const app: { store: Store; lang: Lang; c: Content; /** What the panel shows */ opened: string | null; /** Goes up with each move, so a late animation can tell it is out of date */ visit: number } =
  { store: createStore(typeof document === 'undefined' ? null : storage()), lang: 'en', c: content.en, opened: null, visit: 0 };

let still: MediaQueryList | undefined;
export const calm = (): boolean => (still ??= matchMedia('(prefers-reduced-motion:reduce)')).matches || app.store.data.settings.lessMotion;
