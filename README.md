# weight-sweep

Sweeps a variable font's weight through text, letter by letter, while the line stays put. Point at the text and the weight follows the pointer. No dependencies, any framework.

```sh
npm install weight-sweep
```

```js
import { sweep } from 'weight-sweep';
import 'weight-sweep/style.css';

const s = sweep(document.querySelector('h1'));
```

The text needs a variable font with a weight axis, declared with its range (`font-weight: 100 900` in `@font-face`).

## Options

```js
sweep(el, {
  weights: [100, 800], // at rest, at the peak
  grain: 10, // weights are rounded to steps of about this
  wave: shuffled({ step: 140, rise: 900, fall: 2200 }), // the motion
  lens: true, // the weight follows the pointer: true, 'peak', 'aura' or false
  touch: 'hold', // 'hold': a finger held 150ms; 'instant': at once, no scrolling; or false
  onLens: ({ pointerType }) => {}, // the lens has started
});
```

The lens has two shapes. `'peak'` is heaviest under the pointer. `'aura'` is its inverse: thin under the pointer, with a heavy ring around it. `true` gives a mouse the peak and a finger, which hides what is under it, the aura. `false` turns touch off too.

`sweep` returns:

- `ready`: a promise, resolved when the fonts are in and the letters hold their widths. A hidden text resolves once it shows.
- `pause()`, `play()`: stop and start the wave. The lens works either way.
- `refresh()`: split and measure again, after the text or its font changed.
- `destroy()`: put the element back as it was, with its original text nodes.

### Your own wave

A wave says how far a letter is from rest (0) to peak (1), `ms` into the motion. A letter has its `index` and `count` in reading order, its `order` in a random shuffle, and its centre `x`, `y` in the text's box, 0 to 1.

```js
import { ease, sweep } from 'weight-sweep';

// A crest from side to side, three letters wide each way.
const pass = ({ index, count }, ms) => {
  const t = (ms / 900) % 2;
  const at = (t < 1 ? t : 2 - t) * (count + 5) - 3;
  return ease(Math.max(0, 1 - Math.abs(index - at) / 3));
};
sweep(el, { wave: pass });
```

### Styling

`--sweep-w` holds each letter's weight, for colour or anything else that should follow it. The element has `data-sweep`: `wave`, `lens` or `still`.

```css
.sweep-letter {
  color: color-mix(in oklab, tomato calc((var(--sweep-w) - 100) / 7 * 1%), currentColor);
}
```

Don't put a transition on the weight: it would create every weight in between.

## Frameworks

Call `sweep` when the element mounts, `destroy` when it unmounts, and `refresh` when its text changes. Importing the package on a server is safe.

**React**

```jsx
function Swept({ text }) {
  const ref = useRef(null);
  const s = useRef(null);
  useLayoutEffect(() => {
    s.current = sweep(ref.current);
    return () => s.current.destroy();
  }, []);
  useLayoutEffect(() => s.current.refresh(), [text]);
  return <h1 ref={ref}>{text}</h1>;
}
```

**Vue**

```js
const live = new WeakMap();
const vSweep = {
  mounted: (el) => live.set(el, sweep(el)),
  updated: (el, { value, oldValue }) => value !== oldValue && live.get(el).refresh(),
  beforeUnmount: (el) => live.get(el).destroy(),
};
```

```html
<h1 v-sweep="text">{{ text }}</h1>
```

**Svelte**

```svelte
<h1 {@attach (el) => sweep(el).destroy}>Text</h1>
```

Text inside may change. Elements inside may not come and go: the framework would look for nodes that `sweep` has moved. Remount instead, with a `key`.

## Why it is cheap

- **Widths are pinned.** Each distinct letter is measured once at every weight, and `letter-spacing` makes up the difference. Lines never re-wrap and neighbours never move.
- **Weights are rounded.** Each distinct weight is a font instance with its own glyph cache. There are 71 of them, not one per fraction.
- **Only changes are written.** A letter at rest costs a comparison.
- **Every other frame.** Half the paint, at no visible loss.
- **Nothing runs unseen.** One clock serves every text on the page, and stops when they are all off screen, paused or under the pointer.
- **The pointer reads no layout.** Letter positions are kept from the last resize.

`pnpm bench` runs the same wave over the same 330 letters in headless Chrome. Main-thread time per second, on an Apple silicon Mac:

|                                                   | style | layout | total  |
| ------------------------------------------------- | ----- | ------ | ------ |
| weight-sweep                                      | 7 ms  | 36 ms  | 94 ms  |
| `requestAnimationFrame`, every letter every frame | 5 ms  | 74 ms  | 149 ms |
| CSS keyframes, one animation per letter           | 32 ms | 126 ms | 248 ms |

## Limits

- Not for joined scripts such as Arabic: letters are split apart. Hebrew, Latin, Greek and Cyrillic are fine.
- Not for text that breaks without spaces, such as Chinese, Japanese or Thai, or a long URL: it would stay on one line.
- Not with `text-transform: capitalize`: the widths come out wrong. Write the capitals in the text.
- Kerning and ligatures are off inside a swept text.
- `prefers-reduced-motion` stops the wave. The lens still follows the pointer.
- For a font with an optical size axis, call `refresh()` if the font size changes.

## Development

`pnpm demo` serves the demo at http://localhost:4446/demo/. `pnpm check` runs types, unit tests, formatting and the build; `pnpm test:e2e` runs the browser tests.
