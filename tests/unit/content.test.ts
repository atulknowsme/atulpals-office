import { expect, test } from 'vitest';
import { contentProblems } from '../../scripts/check-content.ts';
import { content } from '../../src/content/index.ts';

const good = { ...content.en, drafts: [] };

test('finished content has no problems', () => expect(contentProblems(good)).toEqual([]));
test('the skills on the résumé are the ones in the office books', () => { const all = (rows: string[]) => rows.join(', ').split(', ').sort(); expect(all(content.en.stack.map(s => s[1]))).toEqual(all(content.en.books.slice(0, 2).map(b => b.skills))); expect(content.en.stack[0]![1]).toMatch(/Python, Go/); });
test('a leftover draft is reported', () => expect(contentProblems({ ...good, drafts: ['how'] }).join()).toContain('how'));
test('fewer than three projects is reported', () => expect(contentProblems({ ...good, projects: good.projects.slice(0, 2) })).toHaveLength(1));
test('a project with no result is reported', () => expect(contentProblems({ ...good, projects: good.projects.map((p, i) => i ? p : { ...p, result: ' ' }) }).join()).toContain('DesignLatch'));
test('an unsafe social link is reported, an empty one is not', () => {
  expect(contentProblems({ ...good, social: [{ ...good.social[0]!, url: 'javascript:alert(1)' }] })).toHaveLength(1);
  expect(contentProblems({ ...good, social: [{ ...good.social[0]!, url: '' }] })).toEqual([]);
});

test('both languages describe the same projects, links and puzzle', () => {
  const facts = (l: 'en' | 'hi') => { const c = content[l]; return { p: c.projects.map(p => [p.slug, p.link?.[1], p.pics.map(x => x.img ?? x.art)]), s: c.social.map(s => s.url), b: c.books.map(b => b.shape), n: [c.jobs, c.education, c.certificates, c.career, c.how, c.cat.facts].map(x => x.length), e: c.email }; };
  expect(facts('hi')).toEqual(facts('en'));
});
test.each(['en', 'hi'] as const)('three cases, four books, and nobody is a frontend developer: %s', l => {
  const c = content[l]; expect(c.projects.map(p => p.slug)).toEqual(['designlatch', 'bhag-naruto-bhag', 'this-office']); expect(c.books).toHaveLength(4);
  expect(JSON.stringify(c)).not.toMatch(/(?<!micro-)front-?end|(?<!माइक्रो-)फ़्रंटएंड/i); for (const p of c.projects) for (const k of ['title', 'need', 'fix', 'short'] as const) expect(p[k], p.slug + ' ' + k).toBeTruthy();
});
test.each(['en', 'hi'] as const)('nothing but approval is missing, and Instagram has its stamp: %s', l => {
  expect(contentProblems({ ...content[l], drafts: [] })).toEqual([]);
  expect(content[l].social.find(s => s.name === 'Instagram')).toMatchObject({ handle: 'atulknowsme', url: 'https://www.instagram.com/atulknowsme/' });
});
