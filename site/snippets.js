// The code under each example, for every framework. Highlighted as the page is built.

export const TEXT = 'The weight of every letter rises and falls, and the line never moves.';
/** For the example of those. */
export const SYMBOLS = 'Rock + roll: 100% (or more)!';
/** Stand for the weights at rest and at the peak, which the page puts in their place: numbers, to be coloured as such, and too long
 *  to turn up in a colour. */
export const WEIGHTS = ['100000001', '900000009'];

const examples = {
  shuffled: {},
  pass: { option: ['wave', 'pass'] },
  ripple: { option: ['wave', 'ripple'] },
  swell: { option: ['wave', 'swell'] },
  breathe: { option: ['wave', 'breathe'] },
  peak: { option: ['lens', 'peak'] },
  aura: { option: ['lens', 'aura'] },
  touch: { option: ['touch', 'instant'] },
  color: {
    option: ['progress', true],
    css: `.sweep-letter {
  color: color-mix(in oklab, royalblue calc(var(--sweep-u) * 100%), currentColor);
}`,
  },
  weights: { option: ['weights', WEIGHTS] },
  symbols: { option: ['symbols', true], text: SYMBOLS },
  ownWave: { own: 'wave' },
  ownLens: { own: 'lens' },
};

/** The functions of one's own, by the option each is for. */
const functions = {
  wave: '({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 500 + index * Math.PI)',
  lens: '(distance, reach) => (distance < reach / 2 ? 1 : 0)',
};
const types = { wave: 'Wave', lens: 'Lens' };
const declared = (own) => `const ${own} = ${functions[own]};\n`;

/** The text on a line of its own. */
const inside = (open, close, indent = '') => `${open}\n${indent}  ${TEXT}\n${indent}${close}`;
const lines = (text, indent) => text.trimEnd().replace(/^(?=.)/gm, indent);
const literal = (value) =>
  Array.isArray(value) ? `[${value.join(', ')}]` : value === true ? 'true' : `'${value}'`;
const object = ({ option, own }) =>
  own ? `{ ${own} }` : option ? `{ ${option[0]}: ${literal(option[1])} }` : '';

/** An option in markup; `list` writes one that is a list. */
const attributes = ([name, value] = [], list) =>
  !name
    ? ''
    : value === true
      ? ` ${name}`
      : ` ${name}=${Array.isArray(value) ? list(value) : `"${value}"`}`;

const frameworks = {
  html: {
    lang: 'html',
    code: ({ option, own }) => {
      const attribute = own ? ' id="own"' : attributes(option, (list) => `"${list.join(' ')}"`);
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
  js: {
    lang: 'js',
    code: (example) => {
      const options = object(example);
      return `import { sweep } from 'weight-sweep';

${example.own ? `${declared(example.own)}\n` : ''}sweep(document.querySelector('h2')${options && `, ${options}`});`;
    },
  },
  react: {
    lang: 'jsx',
    code: ({ option, own }) => {
      const props = own ? ` ${own}={${own}}` : attributes(option, (list) => `{${literal(list)}}`);
      return `import { WeightSweep } from 'weight-sweep/react';

${own ? `${declared(own)}\n` : ''}export const Title = () => (
  ${inside(`<WeightSweep as="h2"${props}>`, '</WeightSweep>', '  ')}
);`;
    },
  },
  next: {
    lang: 'jsx',
    code: (example) => {
      // A page is rendered on the server, and a function cannot be sent from there to the browser.
      const client = example.own ? "'use client';\n\n" : '';
      const [before, text] = frameworks.react.code(example).split('export const Title = () => (');
      return `// app/page.jsx
${client}${before}export default function Page() {
  return (${lines(text.replace(/\n\);$/, ''), '  ')}
  );
}`;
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
  astro: {
    lang: 'astro',
    code: (example) => frameworks.html.code(example).replace(' type="module"', ''),
  },
};

/** `{ [example]: { [framework]: html } }`. */
export const snippets = async (highlight) => {
  const all = {};
  for (const [name, example] of Object.entries(examples)) {
    const css = example.css ? await highlight(example.css, 'css') : '';
    // Astro scopes its styles, and the letters are made in the browser.
    const scoped = `<style>\n${lines(example.css?.replace('.sweep-letter', ':global($&)') ?? '', '  ')}\n</style>`;
    all[name] = {};
    for (const [framework, { lang, code }] of Object.entries(frameworks))
      all[name][framework] =
        (await highlight(code(example).replace(TEXT, example.text ?? TEXT), lang)) +
        (css && framework === 'astro' ? await highlight(scoped, 'astro') : css);
  }
  return all;
};
