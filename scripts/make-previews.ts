/* Takes the pictures shown when a page is shared. Run it by hand when the office changes: npm run previews */
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const server = await preview({ preview: { port: 4178, host: '127.0.0.1' }, logLevel: 'error' }), root = server.resolvedUrls!.local[0]!, browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
try {
  await Promise.all(['en', 'hi'].map(async l => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } }); await page.goto(root + (l === 'hi' ? 'hi/' : '')); await page.waitForFunction(() => 'office' in window);
    await page.addStyleTag({ content: 'header,#intro .row,#intro small{display:none!important}' }); await page.waitForTimeout(2500);
    await page.screenshot({ path: `public/img/preview-${l}.jpg`, type: 'jpeg', quality: 82 });
  }));
} finally { await browser.close(); await server.close(); }
