// What the pages say, for a reader without a browser: `llms.txt`, a short guide to the package, and
// the documentation as Markdown. Made as the pages are built, from docs/docs.md.
import { readFile } from 'node:fs/promises';
import { FILE } from './docs.js';
import { slug } from './src/lib/slug.ts';

export const llms = async (site, description) => {
  const source = await readFile(FILE, 'utf8');
  const files = [...source.matchAll(/^```(\S+) file=(\S+)\n/gm)];
  let docs = source;
  for (const [fence, lang, file] of files) {
    const code = await readFile(new URL(file, import.meta.url), 'utf8');
    docs = docs.replace(fence, () => `\`\`\`${lang}\n${code.trimEnd()}\n`);
  }
  // The live samples in the tables say nothing in plain text.
  docs = docs.replace(/<weight-sweep class="sample"[^>]*>(.*?)<\/weight-sweep>/g, '$1');
  const start = docs.slice(docs.indexOf('\n') + 1, docs.indexOf('\n## '));
  const sections = [...source.matchAll(/^## (.+)$/gm)].map(
    ([, title]) => `- [${title}](${site}docs/#${slug(title)})`,
  );
  return {
    'llms.txt': `# weight-sweep

> ${description}

Use it to make a heading or a short text move by its font weight, on its own or under the pointer. No dependencies. A custom element, a function, and pieces for React, Vue and Svelte; Angular has a directive to copy, and Astro uses the custom element.

- The text needs a variable font with a weight axis, declared with its range.
- In React, Vue and Svelte use \`weight-sweep/react\`, \`weight-sweep/vue\` and \`weight-sweep/svelte\`, not the tag, when the page is rendered on a server.
- In an \`.astro\` file use the tag; style its letters through \`:global(.sweep-letter)\`.
- Nothing to import for styles, and nothing to call when the text changes.
- Put no transition on \`font-weight\`.
- Give the page a pause button: \`paused\` is an option everywhere.
- Not for Arabic and other joined scripts, or for text without spaces.

## Getting started
${start.trimEnd()}

## Documentation

- [All of it, as Markdown](${site}docs/index.md)
${sections.join('\n')}

## Source

- [GitHub](https://github.com/tomerlichtash/weight-sweep)
- [An example in every framework](https://github.com/tomerlichtash/weight-sweep/tree/main/examples)
`,
    'docs/index.md': `# weight-sweep\n\n> ${description}\n\n${docs}`,
  };
};
