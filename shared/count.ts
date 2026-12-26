/* What may be counted. The page and the server share this, so nothing else can be sent or stored. */
export const EVENTS = ['visit', 'clue', 'case-closed', 'project', 'game', 'resume', 'letter-sent', 'letter-backup', 'seconds'] as const;
export type CountEvent = typeof EVENTS[number];
/** visit: 1 for a return visit. clue, project and game: which one, from 1. seconds: time looking at the page. Otherwise 0. */
export interface Count { event: CountEvent; value: number; lang: 'en' | 'hi'; level: 'low' | 'high'; device: 'phone' | 'computer' }

const DAY = 86_400, oneOf = (all: readonly string[], v: unknown) => typeof v === 'string' && all.includes(v);
export function isCount(c: unknown): c is Count {
  if (typeof c !== 'object' || c === null) return false; const { event, value, lang, level, device } = c as Record<string, unknown>;
  return oneOf(EVENTS, event) && Number.isInteger(value) && (value as number) >= 0 && (value as number) <= DAY && oneOf(['en', 'hi'], lang) && oneOf(['low', 'high'], level) && oneOf(['phone', 'computer'], device);
}
