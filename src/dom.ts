/* Small helpers for the page. */
export const $ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document): T => from.querySelector<T>(s)!;
export const $$ = <T extends Element = HTMLElement>(s: string, from: ParentNode = document): T[] => [...from.querySelectorAll<T>(s)];
export const wait = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms));
export const esc = (s: string): string => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const link = ([label, url]: readonly [string, string]): string => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;
export const note = (text: string, bad = false): string => `<p class="note ${bad ? 'bad' : ''}">${text}</p>`;

/** Surface textures for the paper, cork, leather, wood and metal props. */
export function paintTextures(): void {
  const rows: [string, string, number, number, number, number, number, number][] = [['grain', '.8', 3, .3, .18, .06, .55, -.17], ['fibre', '.04 .5', 3, .3, .18, .06, .6, -.2], ['cork', '.32', 4, .2, .09, .02, 1.7, -.62], ['hide', '.42', 2, 0, 0, 0, 1.1, -.35], ['wood', '.008 .22', 4, .08, .03, .01, 1.7, -.55], ['brush', '.006 .9', 2, 1, 1, 1, .5, -.16], ['film', '.9', 2, 0, 0, 0, .9, -.3]];
  for (const [n, f, o, r, g, b, m, a] of rows)
    document.documentElement.style.setProperty('--' + n, `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='${f}' numOctaves='${o}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 ${m} ${a}'/></filter><rect width='300' height='300' filter='url(#n)'/></svg>`)}")`);
}
