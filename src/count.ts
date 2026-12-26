/* Anonymous counts: no cookies, no identifier, and nothing the visitor typed. */
import type { Count, CountEvent } from '../shared/count.ts';
import { app } from './app.ts';

export function count(event: CountEvent, value = 0): void {
  try {
    const c: Count = { event, value, lang: app.lang, level: document.documentElement.dataset.level === 'low' ? 'low' : 'high', device: matchMedia('(pointer:coarse)').matches ? 'phone' : 'computer' };
    navigator.sendBeacon('/api/count', JSON.stringify(c));
  } catch { /* blocked or not supported: play on */ }
}

/** Reloading, or coming back from the résumé, is still the same visit. */
export const isNewVisit = (how: string, from: string, here: string): boolean => how === 'navigate' && !from.startsWith(here + '/');

/** Counts this visit, and later the time spent looking at the page. */
export function countVisit(): void {
  const how = (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)?.type ?? 'navigate';
  if (isNewVisit(how, document.referrer, location.origin)) count('visit', app.store.data.started ? 1 : 0);
  let since: number | null = performance.now();
  const stop = () => { if (since === null) return; const s = Math.round((performance.now() - since) / 1000); since = null; if (s) count('seconds', Math.min(s, 3600)); }; // a forgotten tab counts as an hour at most
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') stop(); else since ??= performance.now(); });
  addEventListener('pagehide', stop); addEventListener('pageshow', () => { since ??= performance.now(); });
}
