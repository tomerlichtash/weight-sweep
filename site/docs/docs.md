## Getting started

```sh
npm install weight-sweep
```

Import the tag once, and put it around any text:

```html
<script type="module">
  import 'weight-sweep/element';
</script>

<h1><weight-sweep>Hello</weight-sweep></h1>
```

Or sweep an element you already have:

```js
import { sweep } from 'weight-sweep';

sweep(document.querySelector('h1'));
```

There is no stylesheet to import, and nothing to call when the text changes.

### The font

The text needs a variable font with a weight axis. Declare the whole range, or the browser stays at one weight:

```css
@font-face {
  font-family: Inter;
  src: url(inter-variable.woff2);
  font-weight: 100 900;
}
```

From Google Fonts, ask for the range too: `family=Inter:wght@100..900`.

### Browsers

Chrome 95, Safari 16.4, Firefox 125, or later.

## Frameworks

Each has its own way in. All of them take [the same options](#options), follow them when they change, and are safe to render on a server.

### React

Version 18 or later.

```jsx
import { WeightSweep } from 'weight-sweep/react';

export const Title = ({ text }) => (
  <WeightSweep as="h1" wave="pass" className="title">
    {text}
  </WeightSweep>
);
```

`as` is the element to render, a `span` by default. Anything else you give it goes to that element.

### Next.js

The same component, with either router. It works as it is in a server component:

```jsx
// app/page.jsx
import { WeightSweep } from 'weight-sweep/react';

export default function Page() {
  return (
    <WeightSweep as="h1" wave="pass">
      Hello
    </WeightSweep>
  );
}
```

For a `wave`, a `lens` or an `onLens` of your own, start the file with `'use client'`: a function cannot go from a server component to the browser.

### Vue

Version 3.

```vue
<script setup>
import { vSweep } from 'weight-sweep/vue';
</script>

<template>
  <h1 v-sweep="{ wave: 'pass' }">{{ text }}</h1>
</template>
```

### Svelte

Version 5.29 or later.

```svelte
<script>
  import { swept } from 'weight-sweep/svelte';
</script>

<h1 {@attach swept({ wave: 'pass' })}>{text}</h1>
```

### Angular

Copy this directive into your app as `weight-sweep.ts`:

```angular-ts file=../examples/angular/src/weight-sweep.ts

```

Then add it to the component's `imports`:

```angular-html
<h1 [weightSweep]="{ wave: 'pass' }">{{ text }}</h1>
```

### Astro

Use the tag. It is safe here in a page built or rendered on a server too: nothing takes an `.astro` file over in the browser, so nothing finds it changed.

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

The letters are made in the browser, without the attribute that Astro scopes styles by. `:global()` lets a style reach them.

With `<ClientRouter />` the tag starts and stops by itself as pages change. A script runs only once there, so `sweep()` needs a call on every page, and a `destroy()` before the page goes:

```js
document.addEventListener('astro:page-load', () => {
  const title = document.querySelector('h1');
  if (!title) return;
  const { destroy } = sweep(title);
  document.addEventListener('astro:before-swap', destroy, { once: true });
});
```

Inside a React, Vue or Svelte island, use that framework's own.

### Anything else

Use the tag, or call `sweep(el)` once the element is on the page and `destroy()` before it goes.

Don't use the tag in a page that a framework renders on a server and then hydrates. It splits its text before the framework takes the page over, and the framework finds it changed.

### What may change inside

The text may. Elements inside may not come and go: the framework would look for nodes that have moved. Remount the whole element instead, with a `key`.

## Options

| Option     | Values                                                           | Default                                 |
| ---------- | ---------------------------------------------------------------- | --------------------------------------- |
| `wave`     | `shuffled`, `pass`, `ripple`, `swell`, `breathe`, or a function  | `shuffled`                              |
| `lens`     | `peak`, `aura`, `false`, or a function                           | `peak` for a mouse, `aura` for a finger |
| `touch`    | `hold`, `instant` or `false`                                     | `hold`                                  |
| `weights`  | At rest and at the peak                                          | `100 800`                               |
| `symbols`  | Sweep punctuation and symbols too                                | `false`                                 |
| `progress` | Give each letter `--sweep-u`, for CSS                            | `false`                                 |
| `paused`   | The wave does not run                                            | `false`                                 |
| `idle`     | `own`: at the weights of your CSS while the wave is stopped      |                                         |
| `grain`    | The step weights are rounded to. Not on the tag                  | `10`                                    |
| `onLens`   | Called with `{ pointerType }` as the lens starts. Not on the tag |                                         |

On the tag they are attributes, or properties of the same name. A property wins over its attribute.

```html
<weight-sweep wave="pass" lens="aura" touch="instant" weights="200 700">Hello</weight-sweep>
```

```js
sweep(el, { wave: 'pass', lens: 'aura', touch: 'instant', weights: [200, 700] });
```

### wave

The motion while nothing points at the text.

| Name       |                                                                           |                                     |
| ---------- | ------------------------------------------------------------------------- | ----------------------------------- |
| `shuffled` | <weight-sweep class="sample">One by one</weight-sweep>                    | Letters in a random order           |
| `pass`     | <weight-sweep class="sample" wave="pass">Side to side</weight-sweep>      | A crest that goes there and back    |
| `ripple`   | <weight-sweep class="sample" wave="ripple">From the middle</weight-sweep> | A ring that spreads to the edges    |
| `swell`    | <weight-sweep class="sample" wave="swell">Rolling along</weight-sweep>    | Soft crests that never rest         |
| `breathe`  | <weight-sweep class="sample" wave="breathe">All at once</weight-sweep>    | The whole text, heavier and lighter |

### lens

The weight follows the pointer, and the wave waits.

| Name   |                                                                       |                                                |
| ------ | --------------------------------------------------------------------- | ---------------------------------------------- |
| `peak` | <weight-sweep class="sample" lens="peak">Point at this</weight-sweep> | Heaviest under the pointer                     |
| `aura` | <weight-sweep class="sample" lens="aura">Point at this</weight-sweep> | Thin under the pointer, a heavy ring around it |

A finger hides what is under it, so by default it gets the aura. A lens you name is used for both. `false` turns the lens off, for touch as well.

### touch

- `hold`: a finger held for 150 ms takes the lens. One that moves first scrolls the page.
- `instant`: the lens starts at once, and the page does not scroll from this text.
- `false`: no lens for a finger. A mouse keeps it.

### weights

At rest, then at the peak: `weights="300 600"` on the tag, `[300, 600]` in code. Stay within what your font has: past its last weight the letters stop getting heavier. The first may be the heavier one.

### symbols

Only letters and digits move by default, and the rest stays at the rest weight. With `symbols`, punctuation and symbols move too:

|           |                                                                                     |
| --------- | ----------------------------------------------------------------------------------- |
| Without   | <weight-sweep class="sample" wave="swell">Rock + roll: 100%!</weight-sweep>         |
| `symbols` | <weight-sweep class="sample" wave="swell" symbols>Rock + roll: 100%!</weight-sweep> |

On the tag the attribute alone turns it on; in code it is `symbols: true`.

### progress

Gives each letter `--sweep-u`, how far it is from rest, 0, to the peak, 1. See [styling](#styling). It is off by default because the browser works it out for every letter that moves, used or not.

On the tag the attribute alone turns it on; in code it is `progress: true`.

### paused

Stops the wave where it is, and starts it again when it goes. The lens works either way. See [a pause button](#a-pause-button).

### idle

Without it, a stopped wave stays where it is, and a letter at rest has the first of the `weights`. With `own`, each letter goes back to the weight your CSS gives it, and `weights` is only the range of the wave and the lens:

|              |                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------- |
| `idle="own"` | <weight-sweep class="sample" idle="own" paused><strong>Point</strong> at this</weight-sweep> |

- When the wave stops, or the lens lets go while it is stopped, the letters ease back in 400 ms. When the system asks for less motion they go back at once.
- `play()` starts the wave from its beginning.
- Punctuation keeps its own weight all along, unless `symbols` is on.
- Each letter is held at the wider of its usual width and the one at its own weight, so the line never moves. It stays in the middle of that width as it gets lighter and heavier.
- While letters are lighter than their own weight, an underline or a selection may show a small gap before a word.
- Until the letters are first pinned they show their own weights, even if the wave is about to start.

If your CSS changes a weight later, call `refresh()`: the widths were measured for the old one. For a text that moves only under a mouse, see [only on hover](#only-on-hover).

## Your own motion

Give `wave` or `lens` a function. Both return how far a letter is from rest, 0, to the peak, 1.

```js
sweep(el, {
  wave: ({ index }, ms) => 0.5 + 0.5 * Math.sin(ms / 500 + index * Math.PI),
  lens: (distance, reach) => (distance < reach / 2 ? 1 : 0),
});
```

On the tag, set them as properties:

```js
document.querySelector('weight-sweep').wave = ({ index }, ms) => (index % 2 ? 1 : 0);
```

### A wave

It gets a letter and the milliseconds the wave has run.

| Letter           |                                                    |
| ---------------- | -------------------------------------------------- |
| `index`, `count` | Its place in reading order, and how many there are |
| `order`          | Its place in a random order                        |
| `x`, `y`         | Its centre in the text's box, 0 to 1 each way      |

It runs for every letter every other frame, so keep it to arithmetic.

### A lens

It gets the letter's `distance` from the pointer in pixels, and the `reach` that the built-in ones use: 8rem, or more for large text.

### Tuning the default

`shuffled` is exported, with its times in milliseconds: between one letter and the next, up to the peak, and back down. `ease` turns 0 to 1 into a soft start and stop.

```js
import { ease, shuffled, sweep } from 'weight-sweep';

sweep(el, { wave: shuffled({ step: 140, rise: 900, fall: 2200 }) });
```

### Types

```ts
import type { Lens, Letter, Sweep, SweepOptions, Wave } from 'weight-sweep';
```

## Control

`sweep()` returns these, and the tag has them as its `sweep` property while it is on the page.

| Method              |                                                                                                     |
| ------------------- | --------------------------------------------------------------------------------------------------- |
| `pause()`, `play()` | Stop and start the wave. The lens works either way. With [`idle`](#idle), letters ease back         |
| `ready`             | A promise: the fonts are in and the letters hold their widths. A hidden text resolves once it shows |
| `refresh()`         | Split and measure again, after the font changed                                                     |
| `destroy()`         | Put the element back as it was. The tag does it when it leaves the page                             |

```js
const { sweep } = document.querySelector('weight-sweep');
await sweep.ready;
sweep.pause();
```

An element can be swept once at a time: call `destroy()` before you sweep it again. The React, Vue and Svelte pieces don't expose these. Use the `paused` option to stop them; for the rest, call `sweep()` yourself.

### Only on hover

A name in several weights, still until a mouse is over it. A crest passes through it from the same side every time, and then it eases back:

```js
const s = sweep(name, { wave: 'pass', lens: false, paused: true, idle: 'own' });
name.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && s.play());
name.addEventListener('pointerleave', () => s.pause());
```

In React and the others, change `paused` instead:

```jsx
const [over, setOver] = useState(false);

<WeightSweep
  wave="pass"
  lens={false}
  idle="own"
  paused={!over}
  onPointerEnter={(e) => setOver(e.pointerType !== 'touch')}
  onPointerLeave={() => setOver(false)}
>
  <b>Ada</b> Lovelace
</WeightSweep>;
```

## Styling

Each letter is a `.sweep-letter`. With the `progress` option, `--sweep-u` says how far it is from rest, 0, to the peak, 1, for color or anything else that should follow it:

```html
<weight-sweep progress>Hello</weight-sweep>
```

```css
.sweep-letter {
  color: color-mix(in oklab, royalblue calc(var(--sweep-u) * 100%), currentColor);
}
```

`--sweep-w` is the letter's weight, with or without `progress`. With [`idle`](#idle), a letter at its own weight has no `--sweep-w`; its `--sweep-u` is 0, and falls to 0 while it eases back. If the two `weights` are the same, `--sweep-u` stays 0.

The element has `data-sweep`, which says what it is doing: `wave`, `lens` or `still`.

```css
h1[data-sweep='lens'] {
  cursor: crosshair;
}
```

It has `data-sweep-ready` once the letters hold their widths, and loses it while a new text is measured. A script that comes too late for the `ready` promise can look for it, and CSS can hide the text until then:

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

Hide it with `visibility`, not `display: none`: a text with no size is never measured.

### Transitions

If the color has a transition, turn it off under the pointer. There every letter changes all the time, and each would run a transition of its own:

```css
.sweep-letter {
  transition: color 0.2s;
}
[data-sweep='lens'] .sweep-letter {
  transition: none;
}
```

Don't put a transition on the weight. The browser would make every weight in between, and that is the cost this package avoids.

## Layout stability

A bolder letter is a wider one. Animate the weight alone, and letters push each other, words jump between lines and the page shifts. Here nothing moves but the weight:

- Every letter is held at one width, by letter-spacing measured for each weight.
- Words stay on their lines, and the text keeps its height.
- Text can still be selected, and lines still wrap when the window changes.

Letters take that width once, when the font is in and the sweep starts. From then on they stay.

### Benchmark

The other ways to sweep a weight through text letter by letter: libraries, each as its author wrote it, and plain JavaScript and CSS. 330 letters going from 100 to 800 and back, in headless Chrome on an Apple M1 Pro:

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

`pnpm bench:rivals` runs it again. Movement is the furthest any letter goes from its place, and time is the main thread's, for each second; CPU is the whole browser's, of one core; memory is what the moving text adds after 20 seconds.

## Pausing

Motion that starts by itself, runs for more than five seconds and stands beside other content needs a way to stop it: that is [WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), and the wave is such motion.

### A pause button

One button for every text on the page, with the tag:

```js
button.addEventListener('click', () => {
  const paused = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', paused);
  for (const text of document.querySelectorAll('weight-sweep')) text.paused = paused;
});
```

In React, Vue, Svelte and Angular `paused` is an option like any other:

```jsx
const [paused, setPaused] = useState(false);

<WeightSweep as="h1" paused={paused}>Hello</WeightSweep>
<button aria-pressed={paused} onClick={() => setPaused(!paused)}>Pause</button>
```

### Reduced motion

When the system asks for less motion, the wave never starts. The lens still follows the pointer, as it moves only when the reader does. Use `lens="false"` to turn that off too.

## Limits

- **Joined scripts**, such as Arabic: letters are split apart. Latin, Hebrew, Greek and Cyrillic are fine.
- **Text without spaces**, such as Chinese, Japanese, Thai or a long URL, stays on one line.
- **`text-transform: capitalize`**: the widths come out wrong. Write the capitals in the text.
- **Kerning and ligatures** are off inside a swept text.
- **Chrome on Linux**: call `refresh()` if the window moves to a screen of another pixel density.
- **Fonts with an optical size axis**: call `refresh()` if the font size changes.

## Something is wrong

### The weight does not change

The font is not variable, or its `@font-face` has no range. See [the font](#the-font).

### Letters look squeezed at the peak

Every letter keeps one width, at any weight. Bring the two weights closer together, or add a little `letter-spacing`.

### A framework reports a hydration mismatch

The tag is in a page that a framework renders on a server and then hydrates. Use [that framework's piece](#frameworks) instead.

### “This element is already swept”

`sweep()` was called twice on it. Call `destroy()` on the first one, as in the cleanup of an effect.

## Changelog

<!-- changelog -->
