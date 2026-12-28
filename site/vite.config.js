import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { codeToHtml } from 'shiki';
import { docs, FILE } from './docs.js';
import { llms } from './llms.js';
import { snippets, SYMBOLS, TEXT, WEIGHTS } from './snippets.js';

// Where it will be: a shared link's picture needs the whole address.
const SITE = 'https://lab.tomerlichtash.com/weight-sweep/';
const DESCRIPTION =
  'Animate a variable font’s weight, letter by letter, with no layout shift: every letter keeps its place. A web component for React, Vue, Svelte, Angular, Astro and plain HTML.';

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

const meta = (attrs) => ({ tag: 'meta', attrs, injectTo: 'head' });

/** What both pages share. */
const pages = {
  name: 'pages',
  async transformIndexHtml(html, { path }) {
    const inDocs = path.includes('/docs/');
    const url = SITE + (inDocs ? 'docs/' : '');
    const title = /<title>(.*?)<\/title>/
      .exec(html)[1]
      .replaceAll('&lt;', '<')
      .replaceAll('&gt;', '>');
    const description = inDocs
      ? /name="description"\s+content="(.*?)"/s.exec(html)[1]
      : DESCRIPTION;
    return {
      html: html
        .replaceAll('DESCRIPTION', DESCRIPTION)
        // For a reader that runs no scripts. The page takes its place.
        .replace('<!-- docs -->', inDocs ? (await docs(highlight)).html : ''),
      tags: [
        {
          // Before the first paint, or a page would flash in the wrong theme.
          tag: 'script',
          injectTo: 'head-prepend',
          children: `const { dataset } = document.documentElement;
dataset.theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
dataset.theme = localStorage.getItem('theme') ?? dataset.theme;`,
        },
        { tag: 'link', attrs: { rel: 'canonical', href: url }, injectTo: 'head' },
        {
          tag: 'link',
          attrs: { rel: 'alternate', type: 'text/markdown', href: `${SITE}docs/index.md` },
          injectTo: 'head',
        },
        meta({ property: 'og:type', content: 'website' }),
        meta({ property: 'og:site_name', content: 'weight-sweep' }),
        meta({ property: 'og:url', content: url }),
        meta({ property: 'og:title', content: title }),
        meta({ property: 'og:description', content: description }),
        meta({ property: 'og:image', content: `${SITE}og.png` }),
        meta({ property: 'og:image:width', content: '1200' }),
        meta({ property: 'og:image:height', content: '630' }),
        meta({ property: 'og:image:alt', content: 'The weight moves. The text doesn’t.' }),
        meta({ name: 'twitter:card', content: 'summary_large_image' }),
      ],
    };
  },
  async generateBundle() {
    for (const [fileName, source] of Object.entries(await llms(SITE, DESCRIPTION)))
      this.emitFile({ type: 'asset', fileName, source });
  },
  // As GitHub Pages does.
  configureServer: ({ middlewares }) =>
    void middlewares.use(async (req, res, next) => {
      if (req.originalUrl === '/docs') return res.writeHead(301, { Location: '/docs/' }).end();
      if (!/^\/(llms\.txt|docs\/index\.md)$/.test(req.originalUrl)) return next();
      const text = (await llms(SITE, DESCRIPTION))[req.originalUrl.slice(1)];
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end(text);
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
