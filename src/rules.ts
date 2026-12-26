/* The puzzle, without any page or 3D code. */
import type { Content } from './content/index.ts';
import { BOOKS, type Progress } from './state.ts';

export type Hint = 'board' | 'lamp' | 'computer' | 'books' | 'safe' | 'closed';

export const safeCode = (p: Progress): string => [...p.order].map(i => p.digits[+i]).join('');
/** What the ultraviolet lamp shows on the wall */
export const shapesInOrder = (c: Content, p: Progress): string[] => [...p.order].map(i => c.books[+i]!.shape);
export const isSealed = (i: number, p: Progress): boolean => i < 3 && !p.open.has(i);
export const isPassword = (word: string): boolean => ['PIXEL', 'पिक्सेल'].includes(word.trim().toUpperCase().normalize('NFC'));
export const nextHint = (p: Progress): Hint =>
  p.pinned.size < 3 ? 'board' : !p.got.has('lamp') ? 'lamp' : !p.got.has('computer') ? 'computer' : p.books.size < BOOKS ? 'books' : !p.got.has('safe') ? 'safe' : 'closed';
