import { expect, test } from 'vitest';
import { langFromPath, pathInLang, setLang, t, typed } from '../../src/i18n.ts';
import en from '../../src/locales/en.json' with { type: 'json' };
import hi from '../../src/locales/hi.json' with { type: 'json' };

const flat = (o: object, at = ''): [string, string][] => Object.entries(o).flatMap(([k, v]) => typeof v === 'string' ? [[at + k, v] as [string, string]] : flat(v, `${at}${k}.`));

test('both languages have the same keys and placeholders', () => {
  const shape = (o: object) => flat(o).map(([k, v]) => [k, (v.match(/\{\{\w+\}\}/g) ?? []).sort()]);
  expect(shape(hi)).toEqual(shape(en));
});

test('the address decides the language', () => {
  expect(['/', '/resume/', '/hi/', '/hi', '/hi/resume/', '/history/'].map(langFromPath)).toEqual(['en', 'en', 'hi', 'hi', 'hi', 'en']);
});

test('switching language keeps the page', () => {
  expect(pathInLang('/resume/', 'hi')).toBe('/hi/resume/');
  expect(pathInLang('/hi/resume/', 'en')).toBe('/resume/');
  expect(pathInLang('/hi/', 'hi')).toBe('/hi/');
  expect(pathInLang('/', 'hi')).toBe('/hi/');
  expect(pathInLang('/hi', 'en')).toBe('/');
});

test('typing Hindi never splits a letter from its vowel sign', () => {
  const s = 'हिन्दी में लिखा';
  const pieces = typed(s, 'hi');
  expect(pieces.join('')).toBe(s);
  expect(pieces.filter(p => /^\p{M}/u.test(p))).toEqual([]);
  expect(typed('abc', 'en')).toEqual(['a', 'b', 'c']);
});

test('text is looked up in the chosen language with its values filled in', async () => {
  await setLang('en');
  expect(t('header.count', { n: 3 })).toBe('3 of 7');
  await setLang('hi');
  expect(t('header.count', { n: 3 })).toContain('3');
});

test('every Hindi line is in Hindi', () => {
  const english = flat(hi).filter(([k, v]) => !/\p{Script=Devanagari}/u.test(v) && !['pc.boot.0', 'letter.yourEmail'].includes(k)); expect(english).toEqual([]);
});
