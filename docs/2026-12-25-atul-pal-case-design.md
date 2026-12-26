# The Atul Pal case: portfolio design

Status: approved by Atul on 2026-12-25, demo first, then the live site. The build plan is `2026-12-25-live-site-plan.md`.

"Atul" marks what Atul asked for. Everything else is a proposal open to change.

## Intent

- Atul: a personal portfolio web app, 2D/3D and interactive, that makes HR, clients, fellow developers and others say "wow".
- Atul: a visitor should stay and explore for about 5 minutes.
- Atul: build on the detective case.
- Atul: solving each mystery must reveal new information about Atul. The demo saved it all for the end.
- Atul: no city game in the computer, because nobody would replay it on a second visit. Use an old computer that behaves like a computer, with one or two simple games.
- Atul: projects sit on a shelf. Clicking one opens it as an old typewritten page with the project's details.

## Goals

1. Every solved clue reveals something about Atul that the visitor has not seen yet.
2. There is a reason to come back after the case is solved.
3. Something impressive is on screen, and reacts, within about 3 seconds on a normal laptop connection.
4. The case takes about 4 to 6 minutes, with games on top of that.
5. Anyone can reach the full résumé and contact details in one click, at any moment.

## Non-goals (first version)

System city, accounts, a CMS, a blog, online leaderboards, multiplayer, languages other than English and Hindi.

## Anti-goals

- A final screen that repeats what the visitor already read.
- A visitor in a hurry feels trapped in a game, or must win a game to learn about Atul.
- Invented achievements, clients or testimonials. Sample content must never go live.

## The case file

A folder stays in the corner of the screen with seven blank pages. Each solved clue plays a short reveal at the object itself, then its page slides into the folder. Visitors can open the folder at any time. The folder shows "3 of 7", so it is also the progress bar.

| Object | What the visitor does | What it reveals about Atul (new each time) |
|---|---|---|
| Phone | Plays the voicemail | **Who Atul is:** name, role and one-line introduction, plus the first lead |
| Evidence board | Ties three problems to three fixes | **Projects:** each correct string breaks the seal on that project's file on the shelf, and its page opens |
| Books | Pulls out each of three books | **Skills:** one area per book, with where it was used |
| Lamp | Fits the ultraviolet bulb from behind the board | **Career path:** a timeline appears on the wall in invisible ink, along with the order of the shapes |
| Computer | Finds the password and logs in | **How Atul works:** notes on solving problems, and what Atul is learning now |
| Cat | Pets it | **The person:** interests and small facts, a different one each time; it also gives hints |
| Safe | Enters the three-digit code | **What's next:** a personal note, what work Atul wants, direct contact and the résumé download |

```
 Phone ─► Board ─► UV bulb ─► Lamp ─► order of shapes ─┐
          Books ───────────────────► digits ───────────┼─► Safe
          Computer ─► login ───────► safe has power ───┘
          Cat: hints and personal facts, any time
```

Rules:

- The arrows are the only locks, except that the phone only points to the board; the board is open from the start. Everything else can be explored in any order.
- The password is a word the visitor finds in the room, and the login screen has a "Forgot password?" hint pointing to it.
- After two wrong tries at any puzzle, a hint appears without being asked for.
- "Case closed" lists the seven pages by title only and adds the solving time. It does not repeat them.

## The project shelf

A wooden shelf on the office wall holds one file box per project, with the project's name on a typed label. It is part of the room from the start.

```
 ┌───────────────────────────────────────┐      ┌─────────────────────────┐
 │ ┌────┐ ┌────┐ ┌────┐ ┌────┐ ┌────┐    │      │ PROJECT FILE No. 2   ⌐╗ │
 │ │ 01 │ │ 02 │ │ 03 │ │ 04 │ │ 05 │    │ ───► │ Name, year, role     photo
 │ │ ●  │ │ ●  │ │ ●  │ │    │ │    │    │click │ The problem ...         │
 │ └────┘ └────┘ └────┘ └────┘ └────┘    │      │ What I built ...        │
 └───────────────────────────────────────┘      │ The result ...          │
   ● = sealed until matched on the board        │ Built with ... / Links  │
                                                └─────────────────────────┘
```

Opening a project:

1. The box slides off the shelf and opens, and a sheet of aged paper rises towards the visitor.
2. The text types itself on with slightly uneven ink. One click, tap or key press shows the whole page at once, and a page already read opens fully typed.
3. The page holds: name, year, role, the problem, what was built, the result, tools used, links, and up to three screenshots clipped on like photographs.
4. Previous and Next move between projects. Closing the page puts it back in its box.

How it fits the mystery:

- The three projects on the evidence board start with a red wax seal. A correct match breaks the seal and opens the page, so the board still reveals something new.
- Other projects are open from the start.
- A visitor who only wants the projects is never blocked: clicking a sealed box offers "Solve it on the board" or "Open it anyway".
- The shelf takes 3 to 12 projects from the content file with no change to the code.

The page is real text in a typewriter typeface, so it stays sharp, scrolls on phones, and works with screen readers. With reduced motion, it appears fully typed.

## The old computer

A chunky beige computer with a curved, slightly glowing screen replaces the demo's laptop. Clicking it moves the camera up to the glass; it starts up, asks for the password, then shows a desktop.

It should feel like a real machine: windows that drag, minimise and close, a taskbar with a clock, double-click icons (single tap on phones), and a shutdown that returns to the room. The look is an original late-1990s style, not a copy of any real system's logos or icons.

| On the desktop | What it does |
|---|---|
| How I work.txt | The page the computer reveals |
| Case file | The pages collected so far |
| Bug Sweeper | Game 1: clear a grid without touching the bugs, in the style of minesweeper |
| Cable Run | Game 2: steer a growing cable to collect packets, in the style of snake |
| Settings | Wallpaper, less motion, start over |

Why someone comes back:

- Bug Sweeper has a new board every day, the same for everyone, and shows how many days in a row the visitor has played.
- Both games keep best scores in the visitor's own browser.
- On a return visit the room remembers the solved case, and a "Straight to the computer" button skips to the desktop.
- Before the case is solved, the games open as soon as the visitor has logged in. Winning is never required.

## Look

The office keeps its demo look: dark green, red, lamplight and rain. The computer is the bright contrast: beige plastic, a teal desktop and grey windows. The résumé view uses the office's type on plain white.

## Résumé view

A normal, fast HTML page at `/resume`: summary, projects, skills, experience, contact, PDF download. It works without 3D, prints cleanly and can be read by search engines and screen readers. It is also what a device without 3D support gets.

## Content

All real content lives in one file that the clues, the computer and the résumé view read. Needed from Atul:

- Résumé, one-line introduction, contact links
- 3 to 12 projects: name, year, role, the problem, what was built, the result, tools, links and screenshots. Three of them go on the evidence board
- Skills in three groups, and the career timeline
- A few lines on how Atul works and what Atul is learning
- 4 to 6 personal facts or interests Atul is happy to make public
- What kind of work Atul wants next
- What must stay private about employer or client work

Claude drafts the wording from those notes and Atul approves it. A build for the live site fails if any sample content is left.

## Approaches

How the computer screen is made decides most of the work:

| Approach | Trade-off |
|---|---|
| **A. Real web page over the screen once the camera arrives (recommended)** | Sharp text, real keyboard and touch input, readable by screen readers, and easy to add programs to. The hand-over from 3D has to be lined up carefully. |
| B. Draw the desktop inside the 3D scene | It stays on the curved glass, but text is blurrier, and windows, typing and touch must all be built by hand. |
| C. Open the computer as a separate page | Least work, but the page load breaks the feeling of sitting down at the machine. |

Approving this document approves approach A.

## How it is built

- Vite, TypeScript and plain Three.js, reusing the demo's room. Static hosting, plus one small function that delivers letters and counts anonymous events.
- Parts: room, clue state, case file folder, project shelf and page, desktop, one module per game. Clue state and game rules are separate from drawing, so they can be tested without a browser.
- The desktop and games load in the background after the room appears.
- Progress, scores and the daily streak are saved in the visitor's browser. The site works if saving is blocked.
- Contact is by a letter, email and profile links (see "Changes since the demo").
- Anonymous, cookie-free analytics count time on site, clues solved, projects opened, games opened, return visits where they can be measured without identifying anyone, and résumé clicks.

## Quality bar

- 50+ frames per second on the integrated Intel graphics the demo was tested on; 30+ on a mid-range phone, lowering detail automatically if needed.
- First load under 1.5 MB.
- Every step works by keyboard and by touch, games included. Reduced-motion visitors get cuts in place of camera moves.
- Checked in Chrome, Edge, Firefox and Safari, and on one real Android phone and one real iPhone.
- 3 to 5 people from outside the project play it before launch. If most stop before the safe, the case gets shorter.

## Build order

1. The room with the new clues, reveals and case file, using marked sample content.
2. The project shelf and typewritten pages.
3. The old computer: start-up, login, desktop, Bug Sweeper, then Cable Run.
4. Résumé view and real content.
5. Phone, keyboard and speed work, outside playtests, launch.

If a date gets tight, `/resume` goes live first, and Cable Run is the first thing to cut.

## Changes since the demo

- Atul: nothing may look like a plain web panel. Every object opens as a themed object, and the room should feel real. Done in the demo.
- Atul: no button bar on screen. The room is the menu: name tags on hover, soft glints on unopened things, and a case file whose blank pages lead to their clues. The list of buttons appears only for keyboard use or when 3D cannot run.
- Atul: visitors can write a letter to Atul, and social links sit beside it as postage stamps.
- Atul: letters are sent directly from the page, with the visitor's own email app as the backup.
- Room sound was added in the demo. It is off until the visitor turns it on.

### How a letter reaches Atul

```
 Seal and send ─► checks ─► /api/letter ─► Resend ─► Atul's inbox ─► "Your letter is on its way"
                                │
                                └─ any failure, or no answer in 8 seconds
                                       └─► the visitor's email app, letter filled in, or copy it
```

- The visitor gives a letter, a name and an email address to reply to. Replying in the inbox goes to the visitor.
- Nothing is stored on the site: the letter goes to the inbox only. An unsent draft stays in the visitor's browser and is cleared once sent.
- Spam protection: Cloudflare Turnstile, a hidden trap field, and 3 letters a minute per visitor address.
- Resend can deliver to the account owner's own address without a custom domain, so the Resend account must be opened with the address that receives the letters.

### Hosting

| Option | Trade-off |
|---|---|
| **Cloudflare Workers (recommended)** | Free static files, 100,000 free function calls a day, and spam protection, rate limits and anonymous counts in the same place. |
| Vercel | Pleasant to use, but the free plan is for non-commercial use, and this site offers freelance work. |
| GitHub Pages | Free, but it cannot run the letter function, so a second service is needed. |

### Settings

Atul: a settings button with graphics (low, high, auto), sound and language.

A small brass plate in the top corner opens a **fuse box** on the office wall. It takes the place of the sound button, so the corner stays at three items: settings, case file, résumé.

```
 ┌──────────── FUSE BOX ────────────┐
 │  Graphics   ( Auto ) Low   High  │
 │  Sound      [ off ▮ on ]         │
 │  Language   [ English ] [ हिन्दी ] │
 │  Motion     [ full ▮ less ]      │
 └──────────────────────────────────┘
```

| Graphics | What the visitor gets |
|---|---|
| High | Full sharpness, detailed shadows, reflections, dust, steam and all the rain |
| Low | Lower sharpness, simpler shadows, no dust or steam, less rain. Everything stays playable |
| Auto (default) | Starts from what the device reports, then measures real speed and adjusts. It steps down when slow, and never flips back and forth |

A visitor's own choice of Low or High is never overridden. Every setting takes effect at once, except language, which opens the other language's address. All are remembered in the visitor's browser.

### Languages

Atul: English and Hindi, using i18n or the market standard.

- **i18next**, the most widely used translation library for JavaScript, holds the interface text. Words about Atul sit in one content file per language with the same shape.
- English is at `/`, Hindi at `/hi/`. Google recommends separate addresses over changing the text on one address. Progress carries over between them.
- Nobody is redirected automatically. A visitor whose browser prefers Hindi sees one small note offering it.
- Technology names, project names, code and the safe's digits stay as they are. The computer accepts both `PIXEL` and `पिक्सेल`.
- Hindi uses its own typefaces, loaded only on Hindi pages: Rozha One for headings, Tiro Devanagari Hindi for typed pages, Kalam for handwriting, Mukta for labels and the computer.
- The typewriter types whole Hindi characters, never half of one. Letter spacing is off, because it breaks the joined line.
- Claude drafts the Hindi and Atul approves it, the same as the English.

### Being found in search

Atul: the site must be SEO friendly.

- Search engines read text, not a 3D room, so real text is built into every page before any script runs.
- Addresses: `/`, `/resume/` and one page per project at `/projects/<name>/`, each also under `/hi/`. Project pages use the typewritten look and can be shared on their own.
- Each page has its own title, description, preview picture, canonical address and links to its other language. The site has a sitemap and `Person` and `ProfilePage` structured data that point to the social profiles.
- After launch, Atul adds the site to Google Search Console and puts its address on GitHub and LinkedIn.
- Realistic aim: come up when someone searches for Atul by name with a job, city or project. Broad searches such as "React developer" are very competitive, and no site can promise a position. An own domain helps.

### GitHub

Atul: use GitHub for the project.

- One repository under `atulknowsme`, private until launch, then public so other developers can read the code.
- Commits use Atul's personal identity for this project only, not the work email this computer uses by default.
- Every push runs the checks and tests automatically. Going live stays a deliberate step.

## Open, for Atul

- When the real content can be ready, and whether there is a launch date
- Which form Hindi should use for Atul: first-person Hindi verbs show gender (*बनाता हूँ* or *बनाती हूँ*)
- Which email address Git commits should carry

## Left to the builder

File layout, camera paths, the password and hint wording, game tuning, wallpapers, analytics product.

## Change of 2026-12-26: a stronger detective voice

Agreed with Atul before launch. Where this differs from the text above, this wins.

- **Voice.** Everything in the office reads like an investigation: Atul is the suspect, the visitor the detective, the cat the witness. The résumé page and PDF stay plain, for HR and search engines. Atul is a Software Developer, never a "frontend developer".
- **Projects.** Only DesignLatch, Bhag Naruto Bhag and This Office. Each has a case title, a crime, a method and a verdict. All three are on the board. Work at Credence Analytics is in the Experience book.
- **Books.** Languages, Skills, Experience and Training, so the safe has four digits.
- **Safe.** Digits and order are drawn at random for each new case and saved with it. A visitor who leaves midway keeps the code, or their clues would be wrong.
- **Phone.** No tape and no transcript. The handset plays a recording in the page's language: two invented voices, Atul's and a woman's, made with free models by `scripts/make-call.py`. The words appear only if the recording cannot play.
- **Pointer.** A 3D brass magnifying glass that enlarges the room and the text under it 1.7 times, and lights up over anything that can be examined. The old computer has its own arrow; text fields keep the normal one. Touch screens have no pointer.
- **Zoom.** Wheel, pinch, or + and -, up to 2.6 times, toward the pointer. Drag to look around while zoomed. Moving to another object ends it.
