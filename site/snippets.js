// The code under each example, for every framework. Highlighted as the page is built.

/** Stands for the text, which the page puts in its place. */
export const TEXT = 'SWEEPTEXT';

const examples = {
  shuffled: {},
  pass: { option: ['wave', 'pass'] },
  peak: { option: ['lens', 'peak'] },
  aura: { option: ['lens', 'aura'] },
  touch: { option: ['touch', 'instant'] },
  color: {
    css: `.sweep-letter {
  color: color-mix(in oklab, orangered calc((var(--sweep-w) - 100) / 7 * 1%), currentColor);
}`,
  },
  ownWave: { own: 'wave' },
  ownLens: { own: 'lens' },
};

/** The functions of one's own, by the option each is for. */
const functions = {
  wave: '({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 400 - index / 3)',
  lens: '(distance, reach) => (distance < reach / 2 ? 1 : 0)',
};
const types = { wave: 'Wave', lens: 'Lens' };
const declared = (own) => `const ${own} = ${functions[own]};\n`;

/** The text on a line of its own. */
const inside = (open, close, indent = '') => `${open}\n${indent}  ${TEXT}\n${indent}${close}`;
const lines = (text, indent) => text.trimEnd().replace(/^(?=.)/gm, indent);
const object = ({ option, own }) =>
  own ? `{ ${own} }` : option ? `{ ${option[0]}: '${option[1]}' }` : '';

const frameworks = {
  html: {
    lang: 'html',
    code: ({ option, own }) => {
      const attribute = own ? ' id="own"' : option ? ` ${option[0]}="${option[1]}"` : '';
      const tag = inside(`<weight-sweep${attribute}>`, '</weight-sweep>');
      if (!own)
        return `<script type="module">
  import 'weight-sweep/element';
</script>

${tag}`;
      return `${tag}

<script type="module">
  import 'weight-sweep/element';

${lines(declared(own), '  ')}
  document.getElementById('own').${own} = ${own};
</script>`;
    },
  },
  react: {
    lang: 'jsx',
    code: ({ option, own }) => {
      const props = own ? ` ${own}={${own}}` : option ? ` ${option[0]}="${option[1]}"` : '';
      return `import { WeightSweep } from 'weight-sweep/react';

${own ? `${declared(own)}\n` : ''}export const Title = () => (
  ${inside(`<WeightSweep as="h2"${props}>`, '</WeightSweep>', '  ')}
);`;
    },
  },
  vue: {
    lang: 'vue',
    code: (example) => {
      const value = object(example);
      return `<script setup>
import { vSweep } from 'weight-sweep/vue';
${example.own ? `\n${declared(example.own)}` : ''}</script>

<template>
  ${inside(`<h2 v-sweep${value && `="${value}"`}>`, '</h2>', '  ')}
</template>`;
    },
  },
  svelte: {
    lang: 'svelte',
    code: (example) => `<script>
  import { swept } from 'weight-sweep/svelte';
${example.own ? `\n${lines(declared(example.own), '  ')}\n` : ''}</script>

${inside(`<h2 {@attach swept(${object(example)})}>`, '</h2>')}`,
  },
  angular: {
    lang: 'angular-ts',
    code: (example) => {
      const { own } = example;
      // Angular's templates have no shorthand for a property.
      const value = own ? `{ ${own}: ${own} }` : object(example);
      const open = value ? `<h2 [weightSweep]="${value}">` : '<h2 weightSweep>';
      return `import { Component } from '@angular/core';
${own ? `import type { ${types[own]} } from 'weight-sweep';\n` : ''}// Copied from examples/angular in the repository.
import { WeightSweep } from './weight-sweep';

@Component({
  selector: 'app-title',
  imports: [WeightSweep],
  template: \`
    ${inside(open, '</h2>', '    ')}
  \`,
})
export class Title {${own ? `\n  ${own}: ${types[own]} = ${functions[own]};\n` : ''}}`;
    },
  },
};

/** `{ [example]: { [framework]: html } }`. */
export const snippets = async (highlight) => {
  const all = {};
  for (const [name, example] of Object.entries(examples)) {
    const css = example.css ? await highlight(example.css, 'css') : '';
    all[name] = {};
    for (const [framework, { lang, code }] of Object.entries(frameworks))
      all[name][framework] = (await highlight(code(example), lang)) + css;
  }
  return all;
};
