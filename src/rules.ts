/* The puzzle, without any page or 3D code. */
import type { Content } from './content/index.ts';
import type { Progress } from './state.ts';

export type Hint = 'board' | 'lamp' | 'computer' | 'books' | 'safe' | 'closed';

export const safeCode = (c: Content): string => c.order.map(s => c.books.find(b => b.shape === s)?.digit).join('');
export const isSealed = (i: number, p: Progress): boolean => i < 3 && !p.open.has(i);
export const isPassword = (word: string): boolean => ['PIXEL', 'पिक्सेल'].includes(word.trim().toUpperCase().normalize('NFC'));
export const nextHint = (p: Progress): Hint =>
  p.pinned.size < 3 ? 'board' : !p.got.has('lamp') ? 'lamp' : !p.got.has('computer') ? 'computer' : p.books.size < 3 ? 'books' : !p.got.has('safe') ? 'safe' : 'closed';
