// docs/docs.md as HTML, with coloured code, and its titles for the menu. Made as the page is built.
import { readFile } from 'node:fs/promises';
import { Marked } from 'marked';
import { slug } from './src/lib/slug.ts';

export const FILE = new URL('./docs/docs.md', import.meta.url);

/** CHANGELOG.md, which release-please writes, as a part of the documentation. */
const changelog = async () =>
  (await readFile(new URL('../CHANGELOG.md', import.meta.url), 'utf8'))
    .replace(/^# .+\n/, '')
    .replace(/^### (.+)$/gm, '**$1**')
    .replace(/^## \[?([^\]\s]+)\]?(?:\(\S+\))? \((.+)\)$/gm, '#### $1\n\n$2')
    // A change links to its pull request; its commit is one click further.
    .replace(/ \(\[[0-9a-f]{7,}\]\(\S+\)\)/g, '')
    .trim();

/** The documentation, as Markdown. */
export const read = async () => {
  const log = await changelog();
  return (await readFile(FILE, 'utf8')).replace('<!-- changelog -->', () => log);
};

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
  const html = await marked.parse(await read());
  const known = new Set(titles.map((t) => t.id));
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g))
    if (!known.has(id)) throw new Error(`docs.md: no title at #${id}`);
  return { html, titles };
};
