import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { codeToHtml } from 'shiki';
import { docs, FILE } from './docs.js';
import { snippets, SYMBOLS, TEXT, WEIGHTS } from './snippets.js';

const path = (url) => fileURLToPath(new URL(url, import.meta.url));

const highlight = (code, lang) =>
  codeToHtml(code, {
    lang,
    themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
    defaultColor: 'light-dark()',
  });

/** `virtual:snippets` and `virtual:docs`: the examples' code and the documentation, as coloured
 *  HTML. Made as the pages are built, so nothing to highlight with is sent to the browser. */
const made = {
  name: 'made',
  resolveId: (id) => (/^virtual:(snippets|docs)$/.test(id) ? `\0${id}` : undefined),
  async load(id) {
    if (id === '\0virtual:snippets')
      return `export const TEXT = ${JSON.stringify(TEXT)};
export const SYMBOLS = ${JSON.stringify(SYMBOLS)};
export const WEIGHTS = ${JSON.stringify(WEIGHTS)};
export const snippets = ${JSON.stringify(await snippets(highlight))};`;
    if (id === '\0virtual:docs') {
      this.addWatchFile(fileURLToPath(FILE));
      const { html, titles } = await docs(highlight);
      return `export const html = ${JSON.stringify(html)};
export const titles = ${JSON.stringify(titles)};`;
    }
  },
};

/** What both pages share. */
const pages = {
  name: 'pages',
  // Before the first paint, or a page would flash in the wrong theme.
  transformIndexHtml: () => [
    {
      tag: 'script',
      injectTo: 'head-prepend',
      children: `const { dataset } = document.documentElement;
dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
dataset.theme = localStorage.getItem('theme') ?? dataset.theme;`,
    },
  ],
  // As GitHub Pages does.
  configureServer: ({ middlewares }) =>
    void middlewares.use('/docs', (req, res, next) => {
      if (req.originalUrl !== '/docs') return next();
      res.writeHead(301, { Location: '/docs/' }).end();
    }),
};

export default {
  // Relative paths: GitHub Pages serves the site from /weight-sweep/.
  base: './',
  appType: 'mpa',
  plugins: [made, pages, react(), tailwindcss()],
  resolve: { alias: { '@': path('./src') } },
  build: { rolldownOptions: { input: [path('./index.html'), path('./docs/index.html')] } },
};
