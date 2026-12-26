import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { builtLangs } from './scripts/check-content.ts';
import { buildPages, fill, robots, sitemap } from './scripts/pages.ts';

const SITE = (process.env.SITE_URL || 'http://127.0.0.1:8787').replace(/\/$/, ''), LIVE = !!process.env.SITE_URL;
/** Set LAUNCHED=1 only after Atul approves the launch. Until then no search engine may list the site. */
const LAUNCHED = process.env.LAUNCHED === '1';

/** One template in, one finished HTML file per page out. */
function pages(): Plugin {
  let out = '', building = false;
  const all = () => buildPages(undefined, builtLangs(), SITE, process.env.GOOGLE_VERIFY);
  return {
    name: 'pages',
    configResolved(c) { out = c.build.outDir; building = c.command === 'build'; },
    async transformIndexHtml(html, ctx) {
      if (building) return html;
      const path = (ctx.originalUrl ?? '/').replace(/[?#].*/, ''), list = await all(), page = list.find(p => p.path === path) ?? list.find(p => p.path === '/404.html')!;
      return fill(html, page).replace('</head>', page.office ? '</head>' : '<link rel="stylesheet" href="/src/fonts.css"><link rel="stylesheet" href="/src/textures.css"><link rel="stylesheet" href="/src/style.css"></head>');
    },
    async closeBundle() {
      if (!building) return;
      const template = await readFile(join(out, 'index.html'), 'utf8'), list = await all();
      const files = [...list.map(p => [p.path.endsWith('.html') ? p.path : p.path + 'index.html', fill(template, p)]), ['sitemap.xml', sitemap(list, SITE)], ['robots.txt', robots(SITE, LIVE)]] as [string, string][];
      if (!LAUNCHED) files.push(['_headers', '/*\n  X-Robots-Tag: noindex\n']);
      for (const [path, text] of files) { const file = join(out, path); await mkdir(dirname(file), { recursive: true }); await writeFile(file, text); }
    }
  };
}

export default defineConfig({
  plugins: [pages()],
  define: { __LANGS__: JSON.stringify(builtLangs()) },
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 800 },
  test: { include: ['tests/unit/**/*.test.ts'] }
});
