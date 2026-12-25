import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { builtLangs } from './scripts/check-content.ts';
import { buildPages, fill } from './scripts/pages.ts';

/** One template in, one finished HTML file per page out. */
function pages(): Plugin {
  let out = '', building = false;
  return {
    name: 'pages',
    configResolved(c) { out = c.build.outDir; building = c.command === 'build'; },
    async transformIndexHtml(html, ctx) {
      if (building) return html;
      const path = (ctx.originalUrl ?? '/').replace(/[?#].*/, ''), all = await buildPages();
      return fill(html, all.find(p => p.path === path) ?? all[0]!);
    },
    async closeBundle() {
      if (!building) return;
      const template = await readFile(join(out, 'index.html'), 'utf8');
      for (const p of await buildPages(undefined, builtLangs())) { const file = join(out, p.path, 'index.html'); await mkdir(dirname(file), { recursive: true }); await writeFile(file, fill(template, p)); }
    }
  };
}

export default defineConfig({
  plugins: [pages()],
  define: { __LANGS__: JSON.stringify(builtLangs()) },
  build: { target: 'es2022', assetsInlineLimit: 0 },
  test: { include: ['tests/unit/**/*.test.ts'] }
});
