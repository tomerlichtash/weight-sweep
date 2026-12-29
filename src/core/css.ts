// The comments are here and not in the text, which ships as it is: a minifier leaves strings alone.
// - Kerning and ligatures: each letter is held to one width by its spacing, and either would move
//   two letters when one of them changes weight.
// - `data-sweep-exact`: only where letters are rounded to whole pixels. Elsewhere it does nothing
//   but thin them.
// - `.sweep-join > …`: a link held to its comma still breaks at its own spaces.
// - `--sweep-w`: the root carries the rest weight, a moving letter its own. With `idle: 'own'` the
//   root has none, and what has none takes the weight of the page around it.
// - `--sweep-u`: how far a letter is from rest, 0, to the peak, 1. Only when asked for: the browser
//   works it out for every letter that moves, whether or not anything uses it. A letter with no
//   weight of ours is at rest.
// - `hover: none`: a press is the lens on a touch screen, and no selection or callout may take it.
const css = `
[data-sweep] {
  font-synthesis-weight: none;
  font-kerning: none;
  font-variant-ligatures: none;
}
[data-sweep-exact] {
  text-rendering: geometricPrecision;
}
.sweep-word,
.sweep-join {
  white-space: nowrap;
}
.sweep-join > :not(.sweep-word) {
  white-space: normal;
}
.sweep-word,
.sweep-letter {
  font-weight: var(--sweep-w);
}
[data-sweep-progress] .sweep-letter {
  --sweep-u: calc((var(--sweep-w, var(--sweep-rest)) - var(--sweep-rest)) / var(--sweep-span));
}
@media (hover: none) {
  [data-sweep-touch] {
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }
}
[data-sweep-touch='instant'] {
  touch-action: none;
}
`;

let sheet: CSSStyleSheet | undefined;

/** Adds the styles to the page the element is in, or to its shadow root, once. */
export const dress = (el: Element) => {
  const root = el.getRootNode();
  const home = root instanceof ShadowRoot ? root : document;
  if (!sheet) {
    sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
  }
  if (!home.adoptedStyleSheets.includes(sheet))
    home.adoptedStyleSheets = [...home.adoptedStyleSheets, sheet];
};
