/** What a wave knows about a letter. */
export type Letter = {
  /** Place in reading order, and how many letters there are. */
  readonly index: number;
  readonly count: number;
  /** Place in a random order of all the letters, 0..count-1. */
  readonly order: number;
  /** The letter's centre in the text's box, 0..1 each way. */
  readonly x: number;
  readonly y: number;
};

/** How far a letter is from rest (0) to peak (1), `ms` into the motion. */
export type Wave = (letter: Letter, ms: number) => number;

/** 0..1 eased in and out. */
export const ease = (u: number) => 0.5 - 0.5 * Math.cos(Math.PI * u);

export type ShuffledOptions = {
  /** Milliseconds between one letter cresting and the next. */
  step?: number;
  /** The crest, in milliseconds: up, then down to rest. */
  rise?: number;
  fall?: number;
};

/** Letters crest one after another in a random order. The crest is fixed in time, not in cycle
 *  share, so a long text does not turn the wave into a flash. */
export const shuffled =
  ({ step = 140, rise = 900, fall = 2200 }: ShuffledOptions = {}): Wave =>
  ({ order, count }, ms) => {
    const cycle = (count - 1) * step + rise + fall;
    const t = (((ms - order * step) % cycle) + cycle) % cycle;
    return t < rise ? ease(t / rise) : t < rise + fall ? ease(1 - (t - rise) / fall) : 0;
  };

/** A crest from side to side and back, three letters wide each way. It keeps its pace, 45ms a
 *  letter, however long the text; a short one still takes 900ms a side. */
export const pass: Wave = ({ index, count }, ms) => {
  const way = count + 5;
  const t = (ms / Math.max(900, way * 45)) % 2;
  const at = (t < 1 ? t : 2 - t) * way - 3;
  return ease(Math.max(0, 1 - Math.abs(index - at) / 3));
};

/** How far a letter is from rest (0) to peak (1), `distance` pixels from the pointer. `reach` is
 *  the distance the built-in shapes work in: 8rem, or more for large text. */
export type Lens = (distance: number, reach: number) => number;

/** Under a mouse: the peak at the pointer, rest at `reach`. */
export const peak: Lens = (d, reach) => ease(1 - Math.min(d / reach, 1));

/** The peak turned inside out, for a finger that hides what is under it: rest at the touch, the
 *  peak on a ring half the reach out, rest again a reach beyond it. */
export const aura: Lens = (d, reach) => {
  const r = reach / 2;
  return ease(d < r ? d / r : 1 - Math.min((d - r) / (r * 2), 1));
};

/** A shuffle of 0..n-1 (Fisher-Yates). */
export const shuffle = (n: number) => {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
};
