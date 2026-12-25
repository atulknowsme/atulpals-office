/* Checks and wording for a letter. The page and the Worker both use this, so they always agree. */
export interface Letter { text: string; from: string; email: string }
/** The first thing to fix. The page turns it into words in the visitor's language. */
export type LetterProblem = keyof Letter;
export const LIMITS = { text: 1200, from: 60, email: 254 };

const ok = (v: unknown, max: number): v is string => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
const oneLine = (v: string) => !/[\r\n\u2028\u2029]/.test(v);

export function checkLetter(l: Letter): LetterProblem | null {
  if (!ok(l.text, LIMITS.text)) return 'text';
  if (!ok(l.from, LIMITS.from) || !oneLine(l.from)) return 'from';
  if (!ok(l.email, LIMITS.email) || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/.test(l.email.trim()) || !oneLine(l.email)) return 'email';
  return null;
}

export const letterBody = (l: Letter): string => `${l.text.trim()}\n\n${l.from.trim()}\n${l.email.trim()}`;
export const mailtoUrl = (l: Letter, to: string, subject: string): string =>
  `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(letterBody(l).replace(/\n/g, '\r\n'))}`;
