import { dress } from './css.js';
import {
  aura,
  breathe,
  pass,
  peak as peakLens,
  ripple,
  shuffle,
  shuffled,
  swell,
  type Lens,
  type Letter,
  type Wave,
} from './motion.js';
import { isRtl, loadFonts, rounds, spacesAfter, spacings, split, type Held } from './text.js';

export { ease, shuffled } from './motion.js';
export type { Lens, Letter, ShuffledOptions, Wave } from './motion.js';

export type SweepOptions = {
  /** The weight at rest and at the peak. Default `[100, 800]`. */
  weights?: [rest: number, peak: number];
  /** Weights are rounded to steps of about this, so the font is instanced a few dozen times
   *  rather than once per integer. Default 10. */
  grain?: number;
  /** Sweeps punctuation and symbols too, not only letters and digits. Default false. */
  symbols?: boolean;
  /** Gives each letter `--sweep-u`, how far it is from rest, 0, to the peak, 1, for color or
   *  anything else in CSS that should follow it. Default false: it costs a little on every letter
   *  that moves. */
  progress?: boolean;
  /** Starts with the wave stopped, until `play()`. The lens works. Every framework's piece and the
   *  tag can change it as the text runs, for a button that stops the motion. Default false. */
  paused?: boolean;
  /** `own`: while the wave is stopped, each letter is at the weight the page's CSS gives it, and
   *  `weights` is only the range of the wave and the lens. It eases back there in 400ms, and
   *  `play()` starts the wave from its beginning. Punctuation keeps its own weight all along.
   *  Without it a stopped wave stays where it is. */
  idle?: 'own' | false;
  /** The motion while nothing points at the text: `shuffled` (the default), letters in a random
   *  order; `pass`, a crest from side to side; `ripple`, a ring from the middle out; `swell`, soft
   *  crests that never rest; `breathe`, all of it at once; or your own. */
  wave?: 'shuffled' | 'pass' | 'ripple' | 'swell' | 'breathe' | Wave;
  /** The weight follows the pointer. `peak`: heaviest under it. `aura`: at rest under it, with a
   *  heavy ring around. Default true: `peak` for a mouse, `aura` for a finger, which hides what
   *  is under it. Or a shape of your own. False turns touch off too. */
  lens?: boolean | 'peak' | 'aura' | Lens;
  /** `hold`: a finger held 150ms takes the lens, one that moves first scrolls the page.
   *  `instant`: the text owns its touches, and the page does not scroll from it. */
  touch?: 'hold' | 'instant' | false;
  /** The lens has started. */
  onLens?: (e: { pointerType: string }) => void;
};

export type Sweep = {
  /** Resolves once the fonts are in and the letters hold their widths. */
  readonly ready: Promise<void>;
  /** Stops the wave where it is, or with `idle: 'own'` lets the letters ease back to their own
   *  weights. The lens still works. */
  pause(): void;
  play(): void;
  /** Splits and measures again, after the font changed. A change of text does it by itself. */
  refresh(): void;
  /** Puts the element back as it was. */
  destroy(): void;
};

type Cell = {
  -readonly [K in keyof Letter]: Letter[K];
} & {
  el: HTMLElement;
  /** Height in pixels. */
  h: number;
  /** The step last written: 0 at rest, `OWN` at its own weight. */
  level: number;
  /** The weight at each step, and the letter-spacing once it is pinned. */
  steps: number[];
  spacing?: string[];
  /** To keep it in the middle of its width: `Held`'s, the letter whose near half of the extra
   *  space is in this one's spacing, the one that has this one's, and the margin that has it when
   *  there is none. */
  extra?: Held['extra'];
  own?: number;
  beside?: Cell;
  carrier?: Cell;
  edge?: 'marginLeft' | 'marginRight';
  /** Its `--sweep-u` while it eases back, where the weight no longer tells it. */
  u?: number;
};

const HOLD = 150;
const SETTLE = 400;
/** The last step of a letter that has a weight of its own. */
const OWN = -1;
const WAVES = { shuffled: shuffled(), pass, ripple, swell, breathe };
const LENSES = { peak: peakLens, aura };

/** What a name stands for; a function stands for itself. */
const named = <F>(table: Record<string, F>, option: string, value: string | F) => {
  if (typeof value !== 'string') return value;
  if (!Object.hasOwn(table, value))
    throw new RangeError(
      `weight-sweep: no ${option} "${value}", only ${Object.keys(table).join(', ')}`,
    );
  return table[value];
};

// One clock for every text on the page, stopped when none of them moves. It ticks every other
// frame: a browser rastering on the CPU pays for every dirtied tile, so half the frames is half
// the cost at no visible loss.
const moving = new Set<(now: number) => void>();
let clock = 0;
let odd = false;
const beat = (now: number) => {
  odd = !odd;
  if (odd)
    for (const tick of moving)
      try {
        tick(now);
      } catch (e) {
        // A wave that throws stops its own text, not every other on the page.
        moving.delete(tick);
        reportError(e);
      }
  clock = moving.size ? requestAnimationFrame(beat) : 0;
};
const start = (tick: (now: number) => void) => {
  moving.add(tick);
  clock ||= requestAnimationFrame(beat);
};

const mounted = new WeakSet<HTMLElement>();

export const sweep = (root: HTMLElement, options: SweepOptions = {}): Sweep => {
  if (mounted.has(root)) throw new Error('weight-sweep: this element is already swept');
  const {
    weights: [rest, peak] = [100, 800],
    grain = 10,
    symbols = false,
    progress = false,
    paused = false,
    idle = false,
    wave: motion = 'shuffled',
    lens = true,
    touch = 'hold',
    onLens,
  } = options;
  if (!(grain > 0) || !Number.isFinite(peak - rest))
    throw new RangeError('weight-sweep: weights must be numbers and grain above 0');
  const wave = named<Wave>(WAVES, 'wave', motion);
  const custom = typeof lens === 'boolean' ? undefined : named<Lens>(LENSES, 'lens', lens);
  const home = named<boolean>({ own: true }, 'idle', idle) ? OWN : 0;
  mounted.add(root);
  dress(root);

  const top = Math.max(1, Math.round(Math.abs(peak - rest) / grain));
  const steps = Array.from({ length: top + 1 }, (_, i) => rest + ((peak - rest) * i) / top);
  const span = peak - rest || 1;
  // A range under one grain has no step of its own to go on with past its ends.
  const step = Math.abs(peak - rest) < grain ? Math.sign(span) * grain : (peak - rest) / top;
  // Held at a width past the middle: a hair loose at rest, a hair tight at the peak.
  const pin = Math.round(top * 0.64);
  /** The steps of a letter with a weight of its own: past the range, those on the way to it, then
   *  the weight itself. */
  const stepsTo = (own: number) => {
    const all = [...steps];
    const at = (own - rest) / step;
    for (let k = top + 1; k < at; k++) all.push(rest + k * step);
    for (let k = -1; k > at; k--) all.push(rest + k * step);
    return [...all, own];
  };
  /** The step nearest a weight between the range and the letter's own. */
  const nearest = (c: Cell, weight: number) => {
    const k = Math.round((weight - rest) / step);
    return k >= 0 && k <= top ? k : Math.min(top + (k < 0 ? -k : k - top), c.steps.length - 1);
  };

  let cells: Cell[] = [];
  let restore = () => {};
  /** The text's box in the window, kept so the pointer needs no layout read per frame. */
  let box = { x: 0, y: 0, w: 1, h: 1 };
  let reach = 1;

  let round = 0;
  let loaded = false;
  let pinned = false;
  /** Has been pinned once. Until then a text with `idle` keeps its own weights. */
  let begun = false;
  let dead = false;
  let playing = !paused;
  let shown = false;
  let pressed = false;
  let held = false;
  let press: ReturnType<typeof setTimeout> | undefined;
  let lit = false;
  let resolve!: () => void;
  let ready = new Promise<void>((r) => (resolve = r));

  // Letter-spacing is all on one side of a letter. With `idle` a letter may be held at far more
  // than its width, and would stand at the edge of it: half of the extra goes to the spacing of the
  // letter before. Not as margins or an offset for each: those cut a selection and an underline.
  const half = (c?: Cell) => (c ? c.extra!.at(c.level)! / 2 : 0);
  const space = (c: Cell) => {
    // The margin is never below 0: Safari leaves such a one out of the width of a box around a line
    // from right to left. What it would be stays in the spacing, a pixel at most in a large text.
    const over = c.carrier ? 0 : Math.min(0, half(c));
    c.el.style.letterSpacing = `${(c.own! + half(c) + half(c.beside) + over).toFixed(5)}em`;
  };
  const hold = (c: Cell) => {
    if (home !== OWN) {
      c.el.style.letterSpacing = c.spacing![c.level];
      return;
    }
    space(c);
    if (c.carrier) space(c.carrier);
    else c.el.style[c.edge!] = `${Math.max(0, half(c)).toFixed(5)}em`;
  };
  /** Finds each letter's neighbours in its word. Letters of two directions are not neighbours:
   *  what is next to them on the line is not what is next in the text. */
  const pair = () => {
    const after = spacesAfter();
    const rtl = cells.map((c) => isRtl(c.el));
    cells.forEach((c, i) => {
      const near = (j: number) =>
        cells[j]?.el.parentElement === c.el.parentElement &&
        (j > i ? c.el.nextSibling : c.el.previousSibling) === cells[j].el &&
        rtl[j] === rtl[i]
          ? cells[j]
          : undefined;
      const onward = after || !rtl[i];
      c.beside = near(onward ? i + 1 : i - 1);
      c.carrier = near(onward ? i - 1 : i + 1);
      c.edge = after && rtl[i] ? 'marginRight' : 'marginLeft';
    });
  };
  /** Writes a letter only when its step changes; at home it carries no weight. */
  const put = (c: Cell, level: number) => {
    if (level === c.level) return;
    c.level = level;
    if (level === home) c.el.style.removeProperty('--sweep-w');
    else c.el.style.setProperty('--sweep-w', String(c.steps[level]));
    if (c.spacing) hold(c);
  };
  const tint = (c: Cell, u?: number) => {
    if (u === c.u) return;
    c.u = u;
    if (u === undefined) c.el.style.removeProperty('--sweep-u');
    else c.el.style.setProperty('--sweep-u', String(u));
  };
  const set = (c: Cell, u: number) => {
    tint(c);
    put(c, u > 0 ? Math.round(Math.min(u, 1) * top) : 0);
  };
  const settle = () => cells.forEach((c) => set(c, 0));

  /** A tick that eases every letter from where it is to its own weight, and then stops. Not a
   *  transition: that would make every weight on the way. */
  const back = () => {
    const from = cells
      .filter((c) => c.level !== OWN)
      .map((c) => {
        const weight = c.steps[c.level];
        return { c, weight, own: c.steps.at(OWN)!, u: c.u ?? (weight - rest) / span };
      });
    let began = 0;
    return (now: number) => {
      began ||= now;
      const left = Math.max(0, 1 - (now - began) / SETTLE) ** 2;
      if (!left) return goHome();
      for (const { c, weight, own, u } of from) {
        put(c, nearest(c, own + (weight - own) * left));
        // From the ease, not the weight: a letter's own may be past the peak, and is still 0.
        if (progress) tint(c, Math.round(u * left * 100) / 100);
      }
    };
  };
  let easing: ReturnType<typeof back> | undefined;
  const halt = () => {
    if (easing) moving.delete(easing);
    easing = undefined;
  };
  const goHome = () => {
    halt();
    for (const c of cells) {
      put(c, OWN);
      tint(c);
    }
  };

  let ms = 0;
  let before = 0;
  const tick = (now: number) => {
    if (before) ms += now - before;
    before = now;
    cells.forEach((c) => set(c, wave(c, ms)));
  };

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  /** With `idle`: the letters are at their own weights, or on the way there. */
  let idling = false;
  /** Runs the wave exactly while it may be seen, and says which state the text is in. */
  const sync = () => {
    const was = idling;
    idling = home === OWN && !lit && (!playing || still.matches);
    if (was && !idling) ms = 0;
    if (!idling) halt();
    // Unseen, or with less motion asked for, there is nothing to ease.
    else if (!shown || !pinned || still.matches) goHome();
    else if (!easing && cells.some((c) => c.level !== OWN)) start((easing = back()));
    const free = playing && !still.matches && !pressed && !lit;
    root.dataset.sweep = lit ? 'lens' : free ? 'wave' : 'still';
    if (free && shown && pinned) {
      if (!moving.has(tick)) before = 0;
      start(tick);
    } else moving.delete(tick);
  };

  const place = () => {
    const r = root.getBoundingClientRect();
    box = { x: r.left, y: r.top, w: r.width || 1, h: r.height || 1 };
    return r;
  };
  const measure = () => {
    const r = place();
    for (const c of cells) {
      const l = c.el.getBoundingClientRect();
      c.x = (l.left - r.left + l.width / 2) / box.w;
      c.y = (l.top - r.top + l.height / 2) / box.h;
      c.h = l.height;
    }
    reach = parseFloat(getComputedStyle(document.documentElement).fontSize) * 8;
  };

  let shape: Lens = peakLens;
  let at = { x: 0, y: 0 };
  let frame = 0;
  const paint = () => {
    for (const c of cells) {
      const d = Math.hypot(c.x * box.w - (at.x - box.x), c.y * box.h - (at.y - box.y));
      set(c, shape(d, Math.max(reach, c.h * 4)));
    }
  };
  const follow = (e: { clientX: number; clientY: number }) => {
    at = { x: e.clientX, y: e.clientY };
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => pinned && paint());
  };
  const light = (pointerType: string, e: { clientX: number; clientY: number }) => {
    lit = true;
    sync();
    // The text may have moved in the window since it was measured.
    place();
    follow(e);
    onLens?.({ pointerType });
  };
  const release = () => {
    clearTimeout(press);
    cancelAnimationFrame(frame);
    const was = lit;
    lit = pressed = held = false;
    // The wave picks up from where the letters are; a reset to rest first would flash.
    if (was && home !== OWN && (still.matches || !playing)) settle();
    sync();
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  if (lens) {
    root.addEventListener(
      'pointerenter',
      (e) => {
        if (e.pointerType === 'touch') return;
        shape = custom ?? peakLens;
        light(e.pointerType, e);
      },
      { signal },
    );
    root.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType !== 'touch' && lit) follow(e);
      },
      { signal },
    );
    root.addEventListener(
      'pointerleave',
      (e) => {
        if (e.pointerType !== 'touch') release();
      },
      { signal },
    );
  }
  // Scrolling, of the page or of a box within it, moves the text under a pointer that stays.
  addEventListener(
    'scroll',
    () => {
      if (!lit) return;
      place();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => pinned && paint());
    },
    { capture: true, passive: true, signal },
  );
  // A press freezes the wave: held it becomes the lens, moved first it is a scroll, with nothing
  // written under it. The page commits to scrolling on the first move, so the hold must settle
  // before that move.
  if (lens && touch) {
    root.dataset.sweepTouch = touch;
    root.addEventListener(
      'touchstart',
      (e) => {
        // Ends a mouse's lens too, or its state would pass for a held finger.
        release();
        if (e.touches.length > 1) return;
        const { clientX, clientY } = e.touches[0];
        pressed = true;
        sync();
        const take = () => {
          held = true;
          shape = custom ?? aura;
          light('touch', { clientX, clientY });
        };
        if (touch === 'instant') take();
        else press = setTimeout(take, HOLD);
      },
      { passive: true, signal },
    );
    root.addEventListener(
      'touchmove',
      (e) => {
        if (!held) return clearTimeout(press);
        e.preventDefault();
        follow(e.touches[0]);
      },
      { passive: false, signal },
    );
    root.addEventListener('touchend', release, { signal });
    root.addEventListener('touchcancel', release, { signal });
  }
  still.addEventListener(
    'change',
    () => {
      if (still.matches && !lit && home !== OWN) settle();
      sync();
    },
    { signal },
  );

  const seen = new IntersectionObserver((entries) => {
    shown = entries.at(-1)!.isIntersecting;
    // An inline element that was hidden gives the size observer nothing to report.
    if (shown && loaded && !pinned) fit();
    sync();
  });
  seen.observe(root);

  // A framework writes to the text nodes it made, which are off the page while the letters stand
  // in for them, or over the letters. What happens inside a word is not its doing: a page
  // translator, say, and answering it would have the two undo each other forever.
  const watch = new MutationObserver((changes) => {
    const outside = ({ target: t }: MutationRecord) =>
      !(t instanceof Element ? t : t.parentElement)?.closest('.sweep-word');
    if (changes.some(outside)) refresh();
  });

  /** Pins the letters the first time the text has a box, which for a hidden one may be late:
   *  hidden, every letter measures 0 wide. */
  const fit = () => {
    if (!root.offsetWidth) return;
    if (!pinned) {
      // The text changed a moment ago: its letters are about to be replaced.
      if (watch.takeRecords().length) return refresh();
      const letters = cells.map((c) => c.el);
      // Before the widths are measured: it changes them.
      root.toggleAttribute('data-sweep-exact', rounds(root, letters, [rest, peak]));
      const table =
        home === OWN
          ? spacings(root, letters, stepsTo, [pin, OWN])
          : spacings(root, letters, () => steps, [pin]);
      // The probes' coming and going.
      watch.takeRecords();
      for (const c of cells) Object.assign(c, table.get(c.el));
      if (home === OWN) pair();
      cells.forEach(hold);
      pinned = begun = true;
      root.dataset.sweepReady = '';
      resolve();
      sync();
    }
    measure();
    if (lit) paint();
  };
  const sized = new ResizeObserver(fit);

  const build = () => {
    const mine = ++round;
    // Until the font is in, a resize must not pin the letters in the one standing in for it.
    loaded = false;
    sized.disconnect();
    const parts = split(root, symbols);
    restore = parts.restore;
    watch.observe(root, { childList: true, characterData: true, subtree: true });
    for (const t of parts.texts) watch.observe(t, { characterData: true });
    const order = shuffle(parts.letters.length);
    cells = parts.letters.map((el, index) => ({
      el,
      index,
      count: order.length,
      order: order[index],
      x: 0,
      y: 0,
      h: 0,
      level: home,
      steps,
    }));
    // A new text in the middle of the wave: its own weights would flash.
    if (begun && !idling) settle();
    loadFonts(parts.letters, [rest, peak]).then(() => {
      if (dead || mine !== round) return;
      loaded = true;
      fit();
      // An inline element has no size to observe; the block it runs in does.
      let block: HTMLElement = root;
      while (getComputedStyle(block).display === 'inline' && block.parentElement)
        block = block.parentElement;
      sized.observe(block);
    });
  };

  const refresh = () => {
    if (dead) return;
    // The finger's events go to a letter about to be replaced: its end would never arrive.
    if (pressed) release();
    watch.disconnect();
    restore();
    if (pinned) ready = new Promise((r) => (resolve = r));
    pinned = false;
    delete root.dataset.sweepReady;
    sync();
    build();
  };

  const vars = {
    // With none, the weight in our styles is the inherited one: the page's.
    '--sweep-w': home === OWN ? 'initial' : rest,
    // What a letter's --sweep-u is made of; the span is never 0, to divide by.
    ...(progress && { '--sweep-rest': rest, '--sweep-span': span }),
  };
  root.toggleAttribute('data-sweep-progress', progress);
  for (const [name, value] of Object.entries(vars)) root.style.setProperty(name, String(value));
  sync();
  build();

  return {
    get ready() {
      return ready;
    },
    pause() {
      playing = false;
      if (!dead) sync();
    },
    play() {
      playing = true;
      if (!dead) sync();
    },
    refresh,
    destroy() {
      if (dead) return;
      dead = true;
      moving.delete(tick);
      halt();
      cancelAnimationFrame(frame);
      clearTimeout(press);
      listeners.abort();
      seen.disconnect();
      sized.disconnect();
      watch.disconnect();
      restore();
      Object.keys(vars).forEach((name) => root.style.removeProperty(name));
      if (!root.getAttribute('style')) root.removeAttribute('style');
      delete root.dataset.sweep;
      delete root.dataset.sweepTouch;
      delete root.dataset.sweepReady;
      root.removeAttribute('data-sweep-exact');
      root.removeAttribute('data-sweep-progress');
      mounted.delete(root);
    },
  };
};
