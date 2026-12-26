# Atul Pal's office

A portfolio you investigate. The visitor searches a detective's office in 3D, and each clue reveals something new about its owner, a software developer in Mumbai. In English and Hindi.

**Visit it:** https://atulpaloffice.atulknowsme.workers.dev

![The office at night](public/img/preview-en.jpg)

## What is inside

- A 3D room drawn with Three.js, with a graphics level that adjusts to the device
- A case to solve, with a new safe code every time, and an old computer with two games
- Plain pages for the résumé, projects and hiring, which work without JavaScript
- Letters sent through a Cloudflare Worker, with the visitor's own email app as the backup
- Anonymous counts only: no cookies, and nothing that identifies a visitor

## Run it

Needs Node.js 24.

```
npm install
npm run dev      # work on it
npm run build    # build it
npm test         # unit tests
npm run e2e      # browser tests, on the built site
```

## Change the content

The words about me are in `src/content/`, and the words of the interface are in `src/locales/`. Each has an English and a Hindi file.
The voices on the phone are made with `scripts/make-call.py`, and the magnifying glass with `npm run glass`.
