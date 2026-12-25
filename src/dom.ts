/* Small helpers for the page. */
export const $ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document): T => from.querySelector<T>(s)!;
export const $$ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document): T[] => [...from.querySelectorAll<T>(s)];
/** While something fills the screen, nothing behind it can be reached. `null` uncovers everything. */
export function cover(id: string | null): void { for (const e of document.body.children) if (e.id !== 'say') e.toggleAttribute('inert', id !== null && e.id !== id); }
export const wait = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms));
export const esc = (s: string): string => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const done = new WeakMap<object, unknown>();
/** A copy of the content with every piece of text escaped. Addresses must come from the original. */
export function escaped<V>(v: V): V {
  if (typeof v === 'string') return esc(v) as V; if (typeof v !== 'object' || v === null) return v;
  if (!done.has(v)) done.set(v, Array.isArray(v) ? v.map(escaped) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, escaped(x)])));
  return done.get(v) as V;
}
export const link = ([label, url]: readonly [string, string]): string => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
export const note = (text: string, bad = false): string => `<p class="note ${bad ? 'bad' : ''}">${text}</p>`;
