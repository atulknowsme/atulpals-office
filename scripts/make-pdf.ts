/* Prints each résumé page to a PDF beside it. Runs after the site is built. */
import { chromium } from '@playwright/test';
import { join } from 'node:path';
import { preview } from 'vite';
import { PDF } from '../src/sheets.ts';
import { builtLangs } from './check-content.ts';

const server = await preview({ preview: { port: 4179, host: '127.0.0.1' }, logLevel: 'error' }), root = server.resolvedUrls!.local[0]!, browser = await chromium.launch();
try {
  await Promise.all(builtLangs().map(async l => {
    const page = await browser.newPage(), base = l === 'hi' ? 'hi/' : ''; await page.goto(`${root}${base}resume/`); await page.evaluate(() => document.fonts.ready.then(() => {}));
    // Links in the file must work after it is downloaded
    await page.evaluate(site => { for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')) a.href = site + a.getAttribute('href'); }, process.env.SITE_URL ?? '');
    await page.pdf({ path: join('dist', base, PDF), preferCSSPageSize: true, tagged: true });
  }));
} finally { await browser.close(); await server.close(); }
