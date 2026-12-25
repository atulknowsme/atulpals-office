import { expect, test } from 'vitest';
import { checkLetter, letterBody, mailtoUrl, type Letter } from '../../shared/letter.ts';

const good: Letter = { text: 'Hello there', from: 'Asha', email: 'asha@example.com' };
test('a complete letter passes', () => expect(checkLetter(good)).toBeNull());
test.each<[string, Partial<Letter>, string]>([
  ['no text', { text: '' }, 'text'], ['only spaces', { text: ' \n ' }, 'text'], ['text too long', { text: 'x'.repeat(1201) }, 'text'],
  ['no name', { from: '  ' }, 'from'], ['name too long', { from: 'x'.repeat(61) }, 'from'], ['line break in name', { from: 'A\r\nBcc: x@y.zz' }, 'from'],
  ['no email', { email: '' }, 'email'], ['not an email', { email: 'asha@' }, 'email'], ['two emails', { email: 'a@b.co,c@d.co' }, 'email'], ['line break in email', { email: 'a@b.co\nx' }, 'email'], ['email too long', { email: 'a'.repeat(250) + '@b.co' }, 'email']
])('%s is refused', (_n, over, field) => expect(checkLetter({ ...good, ...over })).toBe(field));
test('the limits themselves are allowed', () => expect(checkLetter({ ...good, text: 'x'.repeat(1200), from: 'x'.repeat(60) })).toBeNull());
test('values that are not text are refused, not crashed on', () => expect(checkLetter({ text: 5, from: null, email: {} } as unknown as Letter)).toBe('text'));

test('the email app receives every character unchanged', () => {
  const l = { ...good, text: '50% & <b>more</b>\nनमस्ते, हिन्दी' }, u = new URL(mailtoUrl(l, 'me@example.com', 'A letter from Asha'));
  expect(u.pathname).toBe('me@example.com');
  const q = Object.fromEntries(u.search.slice(1).split('&').map(p => p.split('=').map(decodeURIComponent)));
  expect(q.subject).toBe('A letter from Asha');
  expect(q.body!.replace(/\r\n/g, '\n')).toBe(letterBody(l));
  expect(letterBody(l)).toContain('नमस्ते, हिन्दी');
  expect(letterBody(l)).toContain('asha@example.com');
});
