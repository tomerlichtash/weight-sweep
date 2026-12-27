import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { codeToHtml } from 'shiki';
import { snippets, TEXT } from './snippets.js';

const highlight = (code, lang) =>
  codeToHtml(code, {
    lang,
    themes: { light: 'github-light-high-contrast', dark: 'github-dark-high-contrast' },
    defaultColor: 'light-dark()',
  });

/** `virtual:snippets`: the examples' code as coloured HTML. Made as the page is built, so nothing
 *  to highlight with is sent to the browser. */
const code = {
  name: 'snippets',
  resolveId: (id) => (id === 'virtual:snippets' ? '\0snippets' : undefined),
  load: async (id) =>
    id === '\0snippets'
      ? `export const TEXT = ${JSON.stringify(TEXT)};
export const snippets = ${JSON.stringify(await snippets(highlight))};`
      : undefined,
};

export default {
  // Relative paths: GitHub Pages serves the site from /weight-sweep/.
  base: './',
  plugins: [code, react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
};
