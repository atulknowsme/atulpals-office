# Atul Pal's office: live site implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** approved by Atul on 2026-12-25.

**Goal:** Turn the approved office demo into a public site, in English and Hindi, that search engines can read and that sends letters straight to Atul's inbox.

**Architecture:** A static Vite site, ported from `portfolio-demos/office/`, served by one Cloudflare Worker. The Worker answers `/api/letter` and `/api/count` and serves files for everything else. Game rules, progress and letter checks are plain functions with no page or 3D code, so they are tested directly; the page and the room call them.

**Tech stack:** TypeScript, Vite, Three.js 0.159.0 (the demo's version, so the lighting stays the same), i18next, Vitest, Playwright, GitHub Actions, Wrangler 4.36 or later, Resend, Cloudflare Turnstile.

**Spec:** `docs/2026-12-25-atul-pal-case-design.md`

## What Atul needs to do

Claude cannot create accounts or type keys. Only the first row is needed to start.

| Before | Atul does |
|---|---|
| Task 1 | Creates an empty private repository, `atul-pal-office`, on GitHub, and says which email commits should carry (GitHub's own `…@users.noreply.github.com` address keeps it private) |
| Task 11 | Says which Hindi verb form to use, and later approves the Hindi |
| Task 12 | Confirms or corrects the content, and sends the Instagram link, cat facts and optional photo |
| Task 13 | Opens a Resend account **with the email address that should receive letters**, and a free Cloudflare account; types the keys when asked |
| Task 13 | Chooses an address: the free `*.workers.dev` one, or a domain bought by Atul |
| Task 14 | Tries it on a real Android phone and an iPhone, and asks 3 to 5 people to play |

## Global constraints

- 50+ frames per second on the integrated Intel graphics; 30+ on a mid-range phone, lowering detail automatically.
- First load under 1.5 MB. Something impressive on screen within about 3 seconds on a normal laptop connection.
- Every step works by keyboard and by touch, games included. Reduced motion gets cuts in place of camera moves.
- The résumé and contact are one click away at any moment. Winning is never required to learn about Atul.
- No plain web panels and no visible button bar for mouse or touch visitors.
- Cookie-free. No letter text, name or address is ever logged or stored by the site.
- The site works if browser storage is blocked.
- Words about Atul live only in `src/content/en.ts` and `src/content/hi.ts`; interface text only in `src/locales/`. No visible text is written anywhere else. A live build fails while any draft marker is left. No client names and no phone number.
- Use "they" for Atul in third-person copy unless Atul says otherwise. Hindi waits for Atul's choice of verb form.
- Settings: graphics `auto`, `low`, `high` (default `auto`); sound off by default; a visitor's own graphics choice is never overridden.
- Commits never carry the work email.
- Keep the demo's `portfolio-demos/` folder unchanged; it is the visual reference.

## Review focus

1. **A letter sent on a weak connection:** the draft is kept, and the email-app backup appears after 8 seconds (task 6).
2. **Send pressed twice quickly:** one letter arrives, not two (tasks 5 and 6).
3. **Hindi text falling apart:** vowel signs stay joined in typed pages, book spines, box labels and the invisible ink (tasks 2 and 11).
4. **Auto graphics flickering between levels:** it steps down when slow and does not bounce back (task 7).
5. **3D missing, or lost partway through:** the visitor gets the button list and a résumé link, not a dead screen (task 8).

## Files

```
atul-pal-office/
  .github/workflows/check.yml                   src/main.ts          starts everything
  index.html            page template           src/content/         en.ts, hi.ts, types.ts
  shared/letter.ts      checks used by both     src/locales/         en.json, hi.json
  worker/index.ts       routes                  src/i18n.ts          language and typing helper
  worker/letter.ts      sends letters           src/state.ts         progress and saving
  worker/count.ts       anonymous counts        src/settings.ts      settings and the fuse box
  scripts/check-content.ts                      src/quality.ts       graphics levels and Auto
  scripts/pages.ts      builds every page       src/rules.ts         clue rules, hints, code
  scripts/make-pdf.ts                           src/views.ts  src/paper.ts  src/letter.ts
  wrangler.jsonc                                src/desktop.ts  src/sound.ts  src/count.ts
  tests/unit/  tests/e2e/                       src/games/  src/room/
```

---

### Task 1: Project on GitHub that builds and tests

**Files:** create the repository `C:\Personal\atul-pal-office` with `package.json`, `tsconfig.json`, `vite.config.ts`, `wrangler.jsonc`, `playwright.config.ts`, `.gitignore`, `index.html`, `src/main.ts`, `src/style.css`; copy both documents into `docs/`, and the demo's `img/` into `public/img/`.

**Produces:** scripts `dev`, `build` (warns about leftover drafts), `build:live` (fails on them, from task 2), `test` (Vitest), `e2e` (Playwright against `wrangler dev`), `check` (`tsc --noEmit`).

- [ ] Write `tests/e2e/start.spec.ts`, "shows the title": open `/`, expect the heading "Who is Atul Pal?".
- [ ] Run `npm run e2e`. Expected: fails, no page.
- [ ] Set up the project. TypeScript is `strict`. `wrangler.jsonc` serves `./dist`, with `run_worker_first: ["/api/*"]`. `.gitignore` covers `.dev.vars`, `dist`, `node_modules` and `test-results`. Bundle the demo's typefaces locally with `@fontsource` packages, so no visitor data goes to Google. Move `style.css` over unchanged.
- [ ] Run `npm run check && npm run build && npm run e2e`. Expected: all pass.
- [ ] Before the first commit, set `git config user.name` and `user.email` **inside this repository only**, with the address Atul chose. Run `git log -1 --format=%ae` after it. Expected: that address, not the work one.
- [ ] Add `check.yml`: on every push, run `check`, `test`, `build` and the Chromium `e2e` tests. It holds no keys and does not deploy.
- [ ] Commit: `chore: project setup`. Look through `git ls-files` for keys or private files, then push to Atul's repository. Atul signs in when Git asks. Expected: the check passes on GitHub.

### Task 2: Content, languages, progress and clue rules

**Files:** create `src/content/{types,en,hi}.ts`, `src/locales/{en,hi}.json`, `src/i18n.ts`, `src/state.ts`, `src/rules.ts`, `scripts/check-content.ts`; test `tests/unit/{state,rules,content,i18n}.test.ts`.

**Produces:**

```ts
type Clue = 'phone' | 'board' | 'books' | 'lamp' | 'computer' | 'cat' | 'safe';
type Lang = 'en' | 'hi';
export const content: Record<Lang, Content>;   // the demo's DATA fields, plus slug per project and drafts: string[]
export function langFromPath(path: string): Lang;               // '/hi/…' is 'hi', all else 'en'
export function pathInLang(path: string, lang: Lang): string;   // '/resume/' and 'hi' give '/hi/resume/'
export function setLang(lang: Lang): Promise<void>;
export function t(key: string, vars?: Record<string, string | number>): string;
export function typed(text: string, lang: Lang): string[];      // pieces the typewriter adds one at a time
export function isPassword(typedWord: string): boolean;
export interface Store { data: Progress; solve(c: Clue): boolean; save(): void; reset(): void }
export function createStore(storage: Storage | null): Store;
export function safeCode(c: Content): string;
export function isSealed(i: number, p: Progress): boolean;
export function nextHint(p: Progress): 'board' | 'lamp' | 'computer' | 'books' | 'safe' | 'closed';
export function contentProblems(c: Content): string[];
```

- [ ] Write the failing tests:
  - `safeCode` is `'274'` in both languages.
  - `solve('phone')` returns `true` the first time and `false` the second.
  - A saved store loads back with the same clues. Damaged JSON loads as a new game.
  - A storage whose `setItem` throws, and `null` storage, both still let all seven clues be solved.
  - `isSealed` is true for projects 0 to 2 until opened, and always false from 3 on.
  - `nextHint` walks board, lamp, computer, books, safe, closed, in that order.
  - `contentProblems` reports a leftover draft, fewer than 3 projects, a project with no result, and a social link that is not `https://`. An empty social link is allowed and stays hidden.
  - Both locale files have exactly the same keys and the same `{{placeholders}}`. Both content files have the same projects, links, dates and digits.
  - `typed('हिन्दी', 'hi')` never yields a piece that starts with a vowel sign, and its pieces join back to the original.
  - `isPassword` accepts `pixel`, ` PIXEL ` and `पिक्सेल`, and refuses an empty word.
  - `pathInLang` works both ways and never gives `/hi/hi/`.
- [ ] Run `npm test`. Expected: fails.
- [ ] Set up i18next without a language detector, since the address decides the language. `typed` uses `Intl.Segmenter`. `hi` starts as a copy of `en`, with every line listed in `drafts`, until task 11.
- [ ] Port from the demo's `content.js`, `core.js` and `hint()`. Storage key: `atul-office-1`.
- [ ] Run `npm test`. Expected: passes. Commit: `feat: content, languages, progress and clue rules`.

### Task 3: Game rules

**Files:** create `src/games/sweeper-rules.ts`, `src/games/snake-rules.ts`; test `tests/unit/games.test.ts`.

**Produces:**

```ts
export function dayNumber(d: Date): number;                         // local calendar day
export function makeBoard(seed: number): Board;                     // 9 × 9, 10 bugs
export function reveal(b: Board, i: number): 'safe' | 'bug' | 'won';
export function nextStreak(s: { last: number; streak: number }, today: number): { last: number; streak: number };
export function stepCable(c: Cable, dir: Dir): 'moved' | 'ate' | 'crashed';
```

- [ ] Write the failing tests: the same seed gives the same board, with exactly 10 bugs; revealing an empty cell opens its neighbours; clearing 71 cells wins; the cable cannot reverse into itself and grows by one when it eats. For streaks: the next day adds 1, the same day changes nothing, a gap resets to 1, and **an earlier day changes nothing**.
- [ ] Run, port the rules out of the demo's `games.js`, run again. Expected: passes. Commit: `feat: game rules`.

### Task 4: Letter checks shared by page and Worker

**Files:** create `shared/letter.ts`; test `tests/unit/letter-checks.test.ts`.

**Produces:**

```ts
export interface Letter { text: string; from: string; email: string }
export type LetterProblem = keyof Letter;      // the page turns it into words in the visitor's language
export function checkLetter(l: Letter): LetterProblem | null;
export function letterBody(l: Letter): string;
export function mailtoUrl(l: Letter, to: string): string;
```

- [ ] Write the failing tests. Limits: text 1 to 1,200 characters, name 1 to 60, email up to 254. English messages, in `locales/en.json`:
  - text: "The page is still empty. Write a line or two first."
  - from: "Sign your name, so I know who wrote."
  - email: "Add your email, so I can write back."
  - Spaces alone count as empty. A name or email containing a line break is refused.
  - `mailtoUrl` keeps `&`, `%`, `<b>`, line breaks and Hindi text intact after decoding.
- [ ] Run, implement, run. Expected: passes. Commit: `feat: letter checks`.

### Task 5: Worker that sends the letter

**Files:** create `worker/index.ts`, `worker/letter.ts`; test `tests/unit/worker-letter.test.ts`.

**Consumes:** `checkLetter`, `letterBody`.

**Produces:**

```ts
export interface Env { ASSETS: Fetcher; LETTERS: RateLimit; COUNTS: AnalyticsEngineDataset;
  RESEND_KEY: string; TURNSTILE_SECRET: string; MAIL_TO: string; MAIL_FROM: string }
export function handleLetter(req: Request, env: Env, send?: typeof fetch): Promise<Response>;
```

Request: `POST /api/letter`, JSON `{ text, from, email, token, id, website }`. `id` is a UUID made once per draft; `website` is the hidden trap field.

| Case | Answer |
|---|---|
| Sent | 200 `{ ok: true }` |
| Trap field filled in | 200 `{ ok: true }`, nothing sent |
| Fails `checkLetter` | 400 `{ field }` |
| Body over 10 KB | 413 |
| Not `POST` | 405 |
| From another site (`Origin` differs) or Turnstile says no | 403 |
| More than 3 a minute from one address | 429 |
| Resend refuses or does not answer | 502 |

- [ ] Write one failing test per row, passing a fake `send`. Also check that:
  - the mail goes only to `MAIL_TO`, with `reply_to` set to the visitor and plain text only;
  - the subject is `A letter from <name>`;
  - `id` is passed as Resend's `Idempotency-Key`, so a repeat cannot arrive twice;
  - nothing from the letter is passed to `console`.
- [ ] Run, implement, run. `MAIL_FROM` is `Atul's office <onboarding@resend.dev>` until a domain is verified. The rate limit is `{ limit: 3, period: 60 }`, keyed by `CF-Connecting-IP`. Add `.dev.vars.example` with Cloudflare's published Turnstile test keys and a made-up Resend key, so local runs never send real mail.
- [ ] Commit: `feat: send letters`.

### Task 6: Letter screen with the email-app backup

**Files:** create `src/letter.ts`; test `tests/unit/letter-send.test.ts`, `tests/e2e/letter.spec.ts`.

**Consumes:** `checkLetter`, `mailtoUrl`, `Store`.

**Produces:**

```ts
export type SendResult = { kind: 'sent' } | { kind: 'fix'; problem: LetterProblem } | { kind: 'backup' };
export function sendLetter(l: Letter, token: string, id: string, post?: typeof fetch): Promise<SendResult>;
export function letterView(): string;
export function bindLetter(root: HTMLElement): void;
```

- [ ] Write the failing unit tests: 200 gives `sent`; 400 gives `fix`; 403, 429, 502, a network error, and **no answer in 8 seconds** each give `backup`.
- [ ] Write the failing browser tests, answering `/api/letter` from the test:
  - Sent: the sealed envelope shows "Your letter is on its way." and "I'll write back to <email>.", and the draft is cleared.
  - Backup: shows "The post is slow today." with the buttons "Open my email app" and "Copy the letter". The draft survives a reload.
  - Two quick clicks on Seal and send make one request.
  - With storage blocked, a letter still sends.
  - On `/hi/`, the problems and results appear in the Hindi file's words.
- [ ] Run, then build from the demo's letter, with `src/main.ts` opening it in the themed panel until the room exists. Add the field "Write back to me at". Load Turnstile only when the letter opens; if it cannot load, go straight to the backup. The email app opens only when the visitor clicks, because browsers can block it otherwise.
- [ ] Add one line under the button: "Your letter goes to my inbox. This site keeps no copy."
- [ ] Run both test sets. Expected: pass. Commit: `feat: letter screen`.

### Task 7: Settings and graphics levels

**Files:** create `src/settings.ts`, `src/quality.ts`; test `tests/unit/quality.test.ts`, `tests/e2e/settings.spec.ts`.

**Consumes:** `Store`, `t`, `pathInLang`.

**Produces:**

```ts
export type Graphics = 'auto' | 'low' | 'high';
export interface Settings { graphics: Graphics; sound: boolean; lessMotion: boolean }
export interface Level { pixelRatio: number; shadowSize: number; reflections: boolean; dust: boolean; rain: number }
export function levels(devicePixelRatio: number): { low: Level; high: Level };
export function firstLevel(d: { memory?: number; cores?: number; touch: boolean; saveData: boolean }): 'low' | 'high';
export function createAuto(first: 'low' | 'high', ratio: number): { frame(ms: number): Level | null };  // null means no change
export function settingsView(): string;
export function bindSettings(root: HTMLElement, onChange: (s: Settings) => void): void;
```

| | Low | High |
|---|---|---|
| Sharpness (pixel ratio) | up to 1 | up to 2 |
| Shadow size | 1024 | 2048 |
| Reflections, dust and steam | off | on |
| Raindrops | 40 | 110 |

- [ ] Write the failing unit tests:
  - `firstLevel` is `low` with data saving on, with 4 GB of memory or less, or with 4 cores or fewer on a touch device. With nothing reported it is `high`, because Auto will measure.
  - `createAuto`: 3 seconds under 40 frames a second lowers sharpness by a fifth, then switches to Low, with sharpness never under 0.7. After any step down it never steps up in that visit. One slow frame, or a gap over 400 ms from a hidden tab, changes nothing.
- [ ] Write the failing browser tests:
  - The fuse box opens from the first screen and from the room, by mouse, touch and keyboard.
  - Low and High take effect without a reload, and survive one.
  - With High chosen, slow frames never change the level.
  - Choosing हिन्दी on `/resume/` opens `/hi/resume/`, and solved clues are kept.
  - Sound stays off until switched on. Less motion in the fuse box and on the old computer is one shared setting.
- [ ] Run, implement with a themed fuse box using real radio buttons and checkboxes underneath, run. Expected: passes. Commit: `feat: settings`.

### Task 8: The room

**Files:** create `src/room/{scene,objects,weather,camera,pointer}.ts`, `src/sound.ts`; test `tests/e2e/room.spec.ts`.

**Produces:**

```ts
export interface Room { setLevel(l: Level): void; aim(k: Spot | null): void; pullBox(i: number): void; pause(on: boolean): void;
  whereIs(k: string): [number, number] | null }
export function buildRoom(canvas: HTMLCanvasElement, o: { store: Store; content: Content;
  onPick(k: string | null): void; onLost(): void }): Promise<Room>;
```

- [ ] Write the failing tests:
  - The phone, board, books, lamp, computer, cat, safe, letter and a project box each open when clicked at `whereIs(k)`, at 1440 × 810 and at 390 × 780 after dragging.
  - Hovering the lamp shows the tag "Lamp".
  - `setLevel` with Low, then High, changes the drawing size and causes no errors.
  - No button list shows for a mouse visitor; it shows after Tab.
  - With WebGL off, and again after `WEBGL_lose_context.loseContext()`, the button list and a résumé link show.
- [ ] Port `room.js` by responsibility, without changing the look. Replace the demo's sharpness steps with `createAuto`. Keep the soft, rare lightning. Every label drawn on an object comes from `content` or `t`, and waits for its typeface to load. Compare against the demo's screenshots side by side.
- [ ] Run. Expected: passes, with no console errors. Commit: `feat: the office room`.

### Task 9: Clues, case file, projects and computer

**Files:** create `src/{views,paper,desktop}.ts`, `src/games/{sweeper,snake}.ts`; modify `src/main.ts`; test `tests/e2e/case.spec.ts`.

**Consumes:** everything above.

- [ ] Write the failing tests, from the demo's checks:
  - The full case solved by clicking objects only, ending at 7 of 7, at both sizes.
  - The full case solved by keyboard only.
  - Two wrong tries show a hint at the board, the login and the safe.
  - A sealed box offers both choices. A project page types itself once, then opens finished.
  - Bug Sweeper and Cable Run can be played by keyboard and by touch.
  - A return visit offers "Straight to the computer".
  - With reduced motion, the case still finishes.
- [ ] Port `main.js`, `desktop.js` and the drawing half of `games.js`. The computer loads after the room appears, and keeps the demo's retry when a file fails to load.
- [ ] Run. Expected: passes. Commit: `feat: the full case`.

### Task 10: Pages for search, résumé and PDF

**Files:** create `scripts/pages.ts`, `scripts/make-pdf.ts`; modify `vite.config.ts`, `index.html`; test `tests/unit/pages.test.ts`, `tests/e2e/search.spec.ts`.

**Produces:**

```ts
export interface Page { path: string; lang: Lang; title: string; description: string; html: string }
export function buildPages(c: Record<Lang, Content>, site: string): Page[];   // site comes from SITE_URL
export function sitemap(pages: Page[], site: string): string;
```

Pages: `/`, `/resume/` and `/projects/<slug>/` for every project, and the same under `/hi/`.

- [ ] Write the failing tests:
  - With **JavaScript off**, `/` shows the heading, who Atul is, and links to the résumé and every project; `/resume/` shows every job, project, skill and contact link; a project page shows its full text.
  - Every page has one `h1`, the right `lang`, a canonical address, and `hreflang` links for `en`, `hi` and `x-default` that point back at each other. Titles and descriptions are all different; titles are up to 60 characters and descriptions up to 155.
  - The structured data parses as JSON, and its `sameAs` lists only social links that are filled in.
  - The sitemap lists every page once. An unknown address answers 404 with a themed page.
  - With `LANGS=en`, no page, sitemap line or switch mentions Hindi, and unapproved Hindi does not block `build:live`.
  - Content containing `<` is escaped. Nothing scrolls sideways at 390 wide.
  - A PDF exists for each language, at most 2 pages.
- [ ] Implement with the typed-sheet look and print styles. Preview pictures are 1200 × 630, taken from the office, one per language. The PDF is made by Playwright from `/resume/`.
- [ ] The office's résumé panel gains "Open the full page" and "Download PDF". Each typed project page gains a link to its own address.
- [ ] Run. Expected: passes. Commit: `feat: pages for search, résumé and PDF`.

### Task 11: Hindi

**Files:** modify `src/content/hi.ts`, `src/locales/hi.json`, `src/style.css`; test `tests/e2e/hindi.spec.ts`.

- [ ] Write the failing tests:
  - The full case is solved on `/hi/` by clicking objects, at both sizes, using `पिक्सेल` as the password.
  - No visible English sentence is left on `/hi/`, apart from a listed set of names and technologies.
  - No panel, button, tag, book spine or box label cuts off or overflows its Hindi text at 390 wide.
  - Hindi typefaces load on `/hi/` and are never requested on `/`.
  - With the browser set to Hindi, `/` shows the note "हिन्दी में देखें" once and does not redirect.
- [ ] Draft the Hindi in plain everyday language, using Atul's verb form. Set `letter-spacing: 0` for Hindi. Look at every object by eye, at both sizes.
- [ ] Run. Expected: passes. Every Hindi line stays in `drafts` until Atul approves it. Commit: `feat: Hindi`.

### Task 12: Anonymous counts and real content

**Files:** create `worker/count.ts`, `src/count.ts`; modify `src/content/en.ts`, `src/content/hi.ts`, `worker/index.ts`; test `tests/unit/count.test.ts`.

**Produces:** `count(event: CountEvent, value?: number): void`, where `CountEvent` is `'visit' | 'clue' | 'case-closed' | 'project' | 'game' | 'resume' | 'letter-sent' | 'letter-backup' | 'seconds'`.

- [ ] Write the failing tests: an unknown event gets 400; stored points hold only the event, a number, the language, the graphics level and "phone" or "computer", never an address or an identifier; a failed count never disturbs the page. "Return visit" is read from the visitor's own saved progress and sent as a yes or no.
- [ ] Run, implement with Workers Analytics Engine and `navigator.sendBeacon`, run. Commit: `feat: anonymous counts`.
- [ ] Put in Atul's corrections, Instagram link, facts and photo, in both languages. The photo replaces the "?" on the board once the case is closed. Clear `drafts` only for lines Atul has confirmed.
- [ ] Run `npm run build:live`. Expected: `check-content` prints no problems. Commit: `content: approved by Atul`.

### Task 13: Put it online, privately

- [x] **Atul:** open the two accounts, sign in with `npx wrangler login`, and run `npx wrangler secret put <name>` once each for `RESEND_KEY`, `TURNSTILE_SECRET` and `MAIL_TO`, typing the value when asked. Keys never go in a file that is committed, or in chat.
- [x] Ask Atul for a clear yes before the first deploy, since it makes the site reachable by anyone with the address. Until launch, every page is served with `X-Robots-Tag: noindex`.
- [x] Run `npm run build:live && npx wrangler deploy`. Expected: an address that opens the office. Set `SITE_URL` to it, build again and deploy again, so canonical addresses are right.
- [x] Atul sends a real letter from a phone and replies to it. Expected: it reaches the inbox, not spam, and the reply is addressed to the visitor.
- [x] The backup appears when Resend refuses a letter (seen live with a damaged key).

### Task 14: Quality and launch

- [ ] Measure: first load under 1.5 MB, 50+ frames per second on this laptop **with other browser windows closed**, 30+ on a mid-range phone.
- [ ] Run the end-to-end tests in Chromium, Firefox and WebKit. Run an accessibility check with `@axe-core/playwright` on the office, the fuse box, `/hi/` and `/resume/`; expect no serious problems. Run Lighthouse on `/`, `/resume/` and `/hi/`; expect 95 or more for SEO.
- [ ] Atul checks a real Android phone and an iPhone, including the sound.
- [ ] 3 to 5 people from outside the project play it. If most stop before the safe, shorten the case.
- [ ] Atul approves launch. Remove `noindex`, deploy, and tag the release on GitHub.
- [ ] Write `README.md`: what the site is, a picture, how to run it, and how to change the content.
- [ ] **Atul:** make the repository public, if wanted; add the site to Google Search Console and submit the sitemap; put the address on GitHub and LinkedIn. New sites can take days or weeks to appear in results.

## If time gets tight

Launch the English résumé, project pages and letter first (tasks 1, 2, 4, 5, 6, 10, 12, 13). Cable Run is the first thing to cut. Hindi can follow after launch: `LANGS=en` builds without `/hi/` pages, language links and the language switch.

## Decided for you, easy to change

- Visitors must give an email address to send directly, because otherwise you could not answer.
- No copy of letters is kept on the site, so your inbox is the only record.
- The new site gets its own folder and Git history; the demos stay as they are.
- The repository is private until launch, because it holds draft content.
- The sound button moves into settings, so the corner stays uncluttered.
- Each project gets its own page, which gives search engines and people something to link to.
