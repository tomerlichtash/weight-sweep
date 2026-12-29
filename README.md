# weight-sweep

**The weight moves. The text doesn't.**

Animates a variable font's weight, letter by letter, with no layout shift: every letter keeps its place and no line re-wraps. Point at the text and the weight follows the pointer. No dependencies, any framework.

[npm](https://www.npmjs.com/package/weight-sweep) · [Demo](https://lab.tomerlichtash.com/weight-sweep/) · [Documentation](https://lab.tomerlichtash.com/weight-sweep/docs/)

```sh
npm install weight-sweep
```

```html
<script type="module">
  import 'weight-sweep/element';
</script>

<h1><weight-sweep>Hello</weight-sweep></h1>
```

Or on an element you already have:

```js
import { sweep } from 'weight-sweep';

sweep(document.querySelector('h1'));
```

That is all of it: the styles come along, and when the text changes it is swept again.

The text needs a variable font with a weight axis, declared with its range (`font-weight: 100 900` in `@font-face`).

## Options

The same on the tag and in the call:

```html
<weight-sweep wave="pass" lens="aura" touch="instant" weights="200 700">Hello</weight-sweep>
```

```js
sweep(el, { wave: 'pass', lens: 'aura', touch: 'instant', weights: [200, 700] });
```

- `wave`: the motion. `shuffled`, the default: letters in a random order. `pass`: a crest from side to side. `ripple`: a ring from the middle out. `swell`: soft crests that never rest. `breathe`: the whole text at once.
- `lens`: the weight follows the pointer. `peak` is heaviest under it. `aura` is its inverse: thin under the pointer, with a heavy ring around it. By default a mouse gets the peak and a finger, which hides what is under it, the aura. `false` turns touch off too.
- `touch`: `hold`, the default: a finger held 150ms takes the lens. `instant`: at once, and the page does not scroll from the text. Or `false`.
- `weights`: at rest and at the peak. Default 100 and 800.
- `symbols`: sweep punctuation and symbols too, not only letters and digits. Off by default.
- `progress`: give each letter `--sweep-u`, for [color or anything else that should follow it](#styling). Off by default.
- `paused`: the wave does not run. For a pause button, which motion that starts by itself needs ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). Changing it does not start the sweep over.
- `idle`: `own` leaves each letter at the weight your CSS gives it while the wave is stopped, a bold word bold and a light one light. See [only on hover](#only-on-hover).

### Only on hover

A name in several weights that moves only under a mouse:

```js
const s = sweep(name, { wave: 'pass', lens: false, paused: true, idle: 'own' });
name.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && s.play());
name.addEventListener('pointerleave', () => s.pause());
```

With `idle: 'own'`, `weights` is only the range of the wave and the lens. `pause()` eases the letters back to their own weights in 400ms, and `play()` starts the wave from its beginning. Punctuation keeps its own weight all along, unless `symbols` is on. The width never changes: each letter is held at the wider of its usual width and the one at its own weight, and stays in the middle of it. If your CSS changes a weight later, call `refresh()`.

## Your own motion

Give `wave` or `lens` a function in place of a name. Both return how far a letter is from rest (0) to peak (1).

```js
sweep(el, {
  wave: ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 500 + index * Math.PI),
  lens: (distance, reach) => (distance < reach / 2 ? 1 : 0),
});
```

A wave gets the time and a letter: its `index` and `count` in reading order, its `order` in a random shuffle, and its centre `x`, `y` in the text's box, 0 to 1. A lens gets the letter's distance from the pointer in pixels, and the `reach` the built-in ones use: 8rem, or more for large text.

On the tag, set them as properties: `el.wave = fn`.

To tune the default wave, `import { shuffled } from 'weight-sweep'` and pass `shuffled({ step: 140, rise: 900, fall: 2200 })`, in milliseconds. `ease` is exported too.

## Frameworks

Importing the package on a server is safe.

Each has its own way in, safe to render on a server. All take the same options, functions included, and follow them when they change.

**React**, 18 or later, and Next.js with either router:

```jsx
import { WeightSweep } from 'weight-sweep/react';

<WeightSweep as="h1" wave="pass">
  {text}
</WeightSweep>;
```

`as` is the element to render, a `span` by default. It also takes whatever the element does, `className` and the like.

**Vue** 3:

```vue
<script setup>
import { vSweep } from 'weight-sweep/vue';
</script>

<template>
  <h1 v-sweep="{ wave: 'pass' }">{{ text }}</h1>
</template>
```

**Svelte**, 5.29 or later:

```svelte
<script>
  import { swept } from 'weight-sweep/svelte';
</script>

<h1 {@attach swept({ wave: 'pass' })}>{text}</h1>
```

**Angular**: copy [this directive](examples/angular/src/weight-sweep.ts) into your app, and add it to the component's `imports`.

```html
<h1 [weightSweep]="{ wave: 'pass' }">{{ text }}</h1>
```

**Astro**: the tag, also in a page built or rendered on a server. Nothing takes an `.astro` file over in the browser, so nothing finds it changed.

```astro
---
const { text } = Astro.props;
---

<h1><weight-sweep wave="pass" progress>{text}</weight-sweep></h1>

<script>
  import 'weight-sweep/element';
</script>

<style>
  h1 :global(.sweep-letter) {
    color: color-mix(in oklab, tomato calc(var(--sweep-u) * 100%), currentColor);
  }
</style>
```

The letters are made in the browser, so a scoped style reaches them only through `:global()`. With `<ClientRouter />` the tag starts and stops by itself; [`sweep(el)` needs a call on every page](https://lab.tomerlichtash.com/weight-sweep/docs/#astro). Inside a React, Vue or Svelte island, use that framework's own.

**Anything else**: the tag, or `sweep(el)` once the element is on the page and `destroy()` before it goes. Don't use the tag in a page a framework renders on a server and then hydrates: it splits its text before the framework takes the page over, and the framework finds it changed.

There is a working app for each in [`examples/`](examples).

Text inside may change. Elements inside may not come and go: the framework would look for nodes that `sweep` has moved. Remount instead, with a `key`.

## Advanced

`sweep` returns, and the tag has as its `sweep` property:

- `pause()`, `play()`: stop and start the wave. It stops where it is, or eases back with [`idle: 'own'`](#only-on-hover). The lens works either way.
- `ready`: a promise, resolved when the fonts are in and the letters hold their widths. A hidden text resolves once it shows.
- `refresh()`: split and measure again, after the font changed.
- `destroy()`: put the element back as it was, with its original text nodes. The tag does it when it leaves the page.

Two more options, everywhere but on the tag: `grain`, the step weights are rounded to (10), and `onLens({ pointerType })`, called when the lens starts.

### Styling

With `progress`, `--sweep-u` says how far each letter is from rest, 0, to the peak, 1, for color or anything else that should follow it. `--sweep-w`, its weight, is always there, but for letters at their own weight with `idle: 'own'`. `--sweep-u` is 0 for those, and falls to 0 as they ease back.

```html
<weight-sweep progress>Hello</weight-sweep>
```

```css
.sweep-letter {
  color: color-mix(in oklab, tomato calc(var(--sweep-u) * 100%), currentColor);
}
```

The element has `data-sweep`: `wave`, `lens` or `still`. It has `data-sweep-ready` once the letters hold their widths, for a script that comes after `ready`, or to hide the text until then:

```css
@media (scripting: enabled) {
  weight-sweep:not([data-sweep-ready]) {
    animation: wait 3s step-end;
  }
}
@keyframes wait {
  from {
    visibility: hidden;
  }
}
```

After 3 seconds the text shows anyway, should the script never arrive.

If the color has a transition, turn it off under the pointer, where every letter changes all the time:

```css
[data-sweep='lens'] .sweep-letter {
  transition: none;
}
```

Don't put a transition on the weight: it would create every weight in between.

## Why it is cheap

- **Widths are pinned.** Each distinct letter is measured once at every weight, and `letter-spacing` makes up the difference. Lines never re-wrap and neighbours never move.
- **Weights are rounded.** Each distinct weight is a font instance with its own glyph cache. There are 71 of them, not one per fraction.
- **Only changes are written.** A letter at rest costs a comparison.
- **Every other frame.** Half the paint, at no visible loss.
- **Nothing runs unseen.** One clock serves every text on the page, and stops when they are all off screen, paused or under the pointer. In a background tab the browser pauses it.
- **The pointer reads no layout.** Letter positions are kept from the last resize.

`pnpm bench` runs the same wave over the same 330 letters in headless Chrome. Main-thread time per second, and the memory the moving text adds to the page after 20 seconds, on an Apple M1 Pro:

|                                                   | style | layout | total  | memory |
| ------------------------------------------------- | ----- | ------ | ------ | ------ |
| weight-sweep                                      | 6 ms  | 28 ms  | 78 ms  | 36 MB  |
| `requestAnimationFrame`, every letter every frame | 5 ms  | 72 ms  | 146 ms | 80 MB  |
| CSS keyframes, one animation per letter           | 30 ms | 125 ms | 245 ms | 88 MB  |

Nearly all of the memory is the browser's own; the JavaScript heap stays under 1 MB in all three. It is measured on a Mac only.

## Benchmark

The other ways to sweep a weight through text letter by letter: libraries, each as its author wrote it, and plain JavaScript and CSS. `pnpm bench:rivals`: 330 letters going from 100 to 800 and back, in headless Chrome on an Apple M1 Pro. Movement is the furthest any letter goes from its place; time is the main thread's, for each second; CPU is the whole browser's, of one core; memory is what the moving text adds after 20 seconds.

**It moves by itself.** weight-sweep runs `swell` here, where every letter moves at once as in the others. In its default wave most are at rest, and it takes 63 ms and 22%.

|                                      | Movement | Letters that change line | Time   | CPU  | Memory |
| ------------------------------------ | -------- | ------------------------ | ------ | ---- | ------ |
| weight-sweep                         | 0.1 px   | 0                        | 113 ms | 32%  | 31 MB  |
| [FloodText]                          | 60 px    | 0                        | 278 ms | 69%  | 122 MB |
| [React Bits, VariableProximity]      | 58 px    | 0                        | 997 ms | 129% | 362 MB |
| [Fancy, BreathingText]               | 174 px   | 44                       | 261 ms | 44%  | 163 MB |
| JavaScript, every letter every frame | 55 px    | 2                        | 245 ms | 52%  | 51 MB  |
| CSS, one animation per letter        | 56 px    | 2                        | 243 ms | 53%  | 63 MB  |

**It follows the pointer.**

|                                      | Movement | Letters that change line | Time   | CPU | Memory |
| ------------------------------------ | -------- | ------------------------ | ------ | --- | ------ |
| weight-sweep                         | 0 px     | 0                        | 125 ms | 31% | 34 MB  |
| [Magnet Type, MagnetChar]            | 13 px    | 0                        | 135 ms | 31% | 82 MB  |
| [React Bits, VariableProximity]      | 34 px    | 0                        | 803 ms | 98% | 211 MB |
| [Fancy, VariableFontCursorProximity] | 169 px   | 49                       | 728 ms | 90% | 127 MB |

[FloodText]: https://github.com/over-punch/FloodText
[Magnet Type, MagnetChar]: https://github.com/over-punch/MagnetType
[React Bits, VariableProximity]: https://reactbits.dev/text-animations/variable-proximity
[Fancy, BreathingText]: https://www.fancycomponents.dev/docs/components/text/breathing-text
[Fancy, VariableFontCursorProximity]: https://www.fancycomponents.dev/docs/components/text/variable-font-cursor-proximity

## Limits

- Not for joined scripts such as Arabic: letters are split apart. Hebrew, Latin, Greek and Cyrillic are fine.
- Not for text that breaks without spaces, such as Chinese, Japanese or Thai, or a long URL: it would stay on one line.
- Not with `text-transform: capitalize`: the widths come out wrong. Write the capitals in the text.
- Kerning and ligatures are off inside a swept text.
- `prefers-reduced-motion` stops the wave. The lens still follows the pointer.
- In Chrome on Linux, call `refresh()` if the window moves to a screen of another pixel density.
- For a font with an optical size axis, call `refresh()` if the font size changes.

## Development

`pnpm demo:vanilla` runs an example; so do `demo:react`, `demo:next`, `demo:vue`, `demo:svelte`, `demo:angular` and `demo:astro`. React, Vue and Svelte are rendered in the browser at `/` and on the server at `/ssr`; Next.js has `/app` and `/pages`, each with a `/client`; Angular and Astro come from the server.

`pnpm check` runs types, lint, unit tests, formatting and the build; `pnpm test:e2e` runs the browser tests, and `pnpm test:examples` one spec on every example, in Chrome, Safari's engine and Firefox.
