const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** A letter or a digit, in any script, moves; punctuation and symbols stay plain text unless
 *  asked for. The first code point decides, so a letter with its vowel marks moves. */
const moves = (g: string) => /^[\p{L}\p{N}]/u.test(g);

/** Whether a letter is set right to left. Digits never are, Arabic ones included. */
export const isRtl = (el: HTMLElement) => {
  const ch = el.textContent!;
  // ponytail: a symbol goes with its paragraph, so one inside a word of the other direction may
  // stand off the middle. Look at the letters on both sides of it if that ever shows.
  if (!moves(ch)) return getComputedStyle(el).direction === 'rtl';
  return /^[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(ch) && !/^\p{Nd}/u.test(ch);
};

/** Whether letter-spacing goes after a letter in reading order, so on the left of a Hebrew one.
 *  Firefox does that; the others put it on the right of every letter. Nothing that can be measured
 *  tells, so this looks for a property that only Firefox has. */
export const spacesAfter = () => CSS.supports('-moz-orient', 'inline');

const span = (className: string) => {
  const el = document.createElement('span');
  el.className = className;
  return el;
};

const makeWord = (text: string, letters: HTMLElement[], symbols: boolean) => {
  const word = span('sweep-word');
  for (const { segment } of segmenter.segment(text)) {
    if (!symbols && !moves(segment)) {
      word.append(segment);
      continue;
    }
    const el = span('sweep-letter');
    el.textContent = segment;
    word.append(el);
    letters.push(el);
  }
  return word;
};

/** Chrome breaks between two inline boxes whatever joins them, word joiner included; only a
 *  nowrap ancestor holds them. So "Ipsum," or a prefix letter and its link become one. */
const hold = (el: Element) => {
  let run: ChildNode[] = [];
  const flush = () => {
    while (run.at(-1) instanceof Comment) run.pop();
    if (run.filter((n) => !(n instanceof Comment)).length > 1) {
      const join = span('sweep-join');
      run[0].before(join);
      join.append(...run);
    }
    run = [];
  };
  for (const n of [...el.childNodes]) {
    // Frameworks leave comments as anchors: they move with the run, and never start one.
    if (n instanceof Comment) {
      if (run.length) run.push(n);
      continue;
    }
    const text = n.textContent ?? '';
    const inline = !(n instanceof Element) || getComputedStyle(n).display.startsWith('inline');
    if (!text || !inline || /^\s/.test(text)) flush();
    if (text.trim() && inline) run.push(n);
    if (/\s$/.test(text)) flush();
    if (n instanceof Element && !n.classList.contains('sweep-word')) hold(n);
  }
  flush();
};

/** Splits every text under `root` into words of letters, in reading order. `restore` puts back
 *  the very text nodes that were there: a framework still holds them. */
export const split = (root: Element, symbols = false) => {
  const letters: HTMLElement[] = [];
  const swaps: { text: Text; parts: ChildNode[] }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  for (let t = walker.nextNode(); t; t = walker.nextNode()) texts.push(t as Text);
  for (const text of texts) {
    if (!text.data.trim() || text.parentElement?.closest('script, style, svg, textarea, select'))
      continue;
    // Spaces stay text, so lines break there.
    const parts = text.data
      .split(/(\s+)/)
      .filter(Boolean)
      .map((p) => (p.trim() ? makeWord(p, letters, symbols) : document.createTextNode(p)));
    text.replaceWith(...parts);
    swaps.push({ text, parts });
  }
  hold(root);

  const restore = () => {
    root.querySelectorAll('.sweep-join').forEach((j) => j.replaceWith(...j.childNodes));
    for (const { text, parts } of swaps) {
      // Gone if a framework has since written new text over them.
      if (root.contains(parts[0])) parts[0].before(text);
      parts.forEach((p) => p.remove());
    }
  };
  return { letters, texts: swaps.map((s) => s.text), restore };
};

/** The style each letter is set in, letters of one style together. */
export const styles = (letters: HTMLElement[]) => {
  const groups = new Map<string, { css: CSSStyleDeclaration; letters: HTMLElement[] }>();
  const keys = new Map<Element, string>();
  for (const el of letters) {
    const word = el.parentElement!;
    let key = keys.get(word);
    if (key === undefined) {
      const css = getComputedStyle(word);
      key = [
        css.fontFamily,
        css.fontStyle,
        css.fontStretch,
        // One for all, unless letters may be at their own.
        css.fontWeight,
        css.fontSize,
        css.fontVariationSettings,
        css.fontFeatureSettings,
        css.fontVariantCaps,
        css.textTransform,
        css.letterSpacing,
      ].join('|');
      keys.set(word, key);
      if (!groups.has(key)) groups.set(key, { css, letters: [] });
    }
    groups.get(key)!.letters.push(el);
  }
  return [...groups.values()];
};

/** `weights`, and the one the page gives if it is not among them. */
const withOwn = (weights: number[], css: CSSStyleDeclaration) => [
  ...new Set([...weights, Number(css.fontWeight)]),
];

/** Loads the fonts the letters are set in. Not `document.fonts.ready`: that is already resolved
 *  for a text mounted later, before the browser has asked for its font. */
export const loadFonts = async (letters: HTMLElement[], weights: number[]) => {
  await Promise.all(
    styles(letters).flatMap(({ css, letters }) => {
      const text = [...new Set(letters.map((el) => el.textContent!))].join('');
      return withOwn(weights, css).map((w) =>
        document.fonts
          .load(`${css.fontStyle} ${w} ${css.fontSize} ${css.fontFamily}`, text)
          .catch(() => []),
      );
    }),
  );
  // WebKit loads only the first family that has no unicode-range, even for letters it lacks. The
  // layout asks for the font that does have them.
  letters[0]?.getBoundingClientRect();
  await Promise.all(
    [...document.fonts].filter((f) => f.status === 'loading').map((f) => f.loaded.catch(() => f)),
  );
};

const COPIED = [
  'fontFamily',
  'fontStyle',
  'fontStretch',
  'fontVariationSettings',
  'fontFeatureSettings',
  'fontVariantCaps',
  'textTransform',
] as const;

/** Whether the browser rounds each letter to whole pixels, as Chrome does on Linux: no spacing in
 *  em can hold such letters. Measured at the size they are set in, as a pixel is nothing at the
 *  1000px of `spacings`. */
export const rounds = (root: HTMLElement, letters: HTMLElement[], weights: number[]) => {
  const probe = document.createElement('span');
  probe.style.cssText = 'position: absolute; visibility: hidden; white-space: pre';
  const pairs = styles(letters).flatMap(({ css, letters }) =>
    [...new Set(letters.map((el) => el.textContent!))].flatMap((ch) =>
      withOwn(weights, css).map((w) =>
        ['auto', 'geometricPrecision'].map((rendering) => {
          const s = document.createElement('span');
          s.textContent = ch;
          for (const p of COPIED) s.style[p] = css[p];
          s.style.fontSize = css.fontSize;
          s.style.fontWeight = String(w);
          s.style.textRendering = rendering;
          // A box of its own: Firefox kerns a letter with the one beside it, across elements.
          s.style.display = 'inline-block';
          probe.append(s);
          return s;
        }),
      ),
    ),
  );
  root.append(probe);
  // The width before any transform: scaled down, a pixel would pass for nothing.
  const width = (el: Element) => parseFloat(getComputedStyle(el).width);
  const off = pairs.some(([a, b]) => Math.abs(width(a) - width(b)) > 0.05);
  probe.remove();
  return off;
};

export type Held = { steps: number[]; spacing: string[]; extra: number[]; own: number };

/** Measures every distinct letter at every weight, one layout pass per style, and returns for
 *  each letter those weights and the letter-spacing that holds it at one width: the widest it has
 *  at the steps in `pins`. `stepsTo` gives the weights for a letter whose own is `own`. In em, so
 *  any later font size carries it; as spacing, so letters stay inline text and a selection runs
 *  through them unbroken. `extra` is the part of the spacing that is ours, `own` the text's. */
export const spacings = (
  root: HTMLElement,
  letters: HTMLElement[],
  stepsTo: (own: number) => number[],
  pins: number[],
) => {
  const out = new Map<HTMLElement, Held>();
  letters.forEach((el) => (el.style.letterSpacing = ''));
  for (const { css, letters: group } of styles(letters)) {
    const steps = stepsTo(Number(css.fontWeight));
    const own = (parseFloat(css.letterSpacing) || 0) / parseFloat(css.fontSize);
    const probe = document.createElement('span');
    // Large, so the layout's rounding of each width is a negligible share of an em.
    probe.style.cssText =
      'position: absolute; visibility: hidden; white-space: pre; font-size: 1000px';
    // In the root, dressed as the letters: where they are may be hidden, and measure 0.
    for (const p of COPIED) probe.style[p] = css[p];
    // At 1000px the browser would pick the display cut of a font with an optical size axis.
    if (css.fontOpticalSizing !== 'none' && !css.fontVariationSettings.includes('opsz')) {
      const axes = css.fontVariationSettings;
      probe.style.fontVariationSettings = `${axes && axes !== 'normal' ? `${axes}, ` : ''}"opsz" ${parseFloat(css.fontSize)}`;
    }
    // One em as rendered, so a scaled ancestor cancels out.
    const em = document.createElement('span');
    em.style.cssText = 'display: block; width: 1em';
    probe.append(em);
    const chars = [...new Set(group.map((el) => el.textContent!))];
    const cells = chars.map((ch) => {
      const row = document.createElement('span');
      row.style.display = 'block';
      const spans = steps.map((w) => {
        const s = document.createElement('span');
        s.textContent = ch;
        s.style.fontWeight = String(w);
        return s;
      });
      row.append(...spans);
      probe.append(row);
      return spans;
    });
    root.append(probe);
    const size = em.getBoundingClientRect().width;
    const table = new Map(
      chars.map((ch, i) => {
        const adv = cells[i].map((s) => s.getBoundingClientRect().width / size);
        const width = Math.max(...pins.map((i) => adv.at(i)!));
        const extra = adv.map((a) => width - a);
        const spacing = extra.map((e) => `${(own + e).toFixed(5)}em`);
        return [ch, { steps, spacing, extra, own }];
      }),
    );
    probe.remove();
    group.forEach((el) => out.set(el, table.get(el.textContent!)!));
  }
  return out;
};
