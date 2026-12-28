// docs/docs.md as HTML, with coloured code, and its titles for the menu. Made as the page is built.
import { readFile } from 'node:fs/promises';
import { Marked } from 'marked';
import { slug } from './src/lib/slug.ts';

export const FILE = new URL('./docs/docs.md', import.meta.url);

export const docs = async (highlight) => {
  const titles = [];
  const marked = new Marked({
    async: true,
    walkTokens: async (token) => {
      if (token.type !== 'code') return;
      // ```ts file=path: the code of a file, so that the two cannot differ.
      const [lang, file] = token.lang.split(' file=');
      const code = file ? await readFile(new URL(file, import.meta.url), 'utf8') : token.text;
      token.html = await highlight(code.trimEnd(), lang);
    },
    renderer: {
      code: ({ html }) => html,
      heading({ tokens, text, depth }) {
        const id = slug(text);
        if (titles.some((t) => t.id === id)) throw new Error(`docs.md: two titles at #${id}`);
        titles.push({ id, text, depth });
        return `<h${depth} id="${id}"><a href="#${id}">${this.parser.parseInline(tokens)}</a></h${depth}>`;
      },
      table({ header, rows }) {
        const cells = (row, tag) =>
          `<tr>${row.map((c) => `<${tag}>${this.parser.parseInline(c.tokens)}</${tag}>`).join('')}</tr>`;
        const head = header.some((c) => c.text) ? `<thead>${cells(header, 'th')}</thead>` : '';
        // It scrolls by itself on a phone, not the page.
        return `<div class="table"><table>${head}<tbody>${rows.map((r) => cells(r, 'td')).join('')}</tbody></table></div>`;
      },
    },
  });
  const html = await marked.parse(await readFile(FILE, 'utf8'));
  const known = new Set(titles.map((t) => t.id));
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g))
    if (!known.has(id)) throw new Error(`docs.md: no title at #${id}`);
  return { html, titles };
};
