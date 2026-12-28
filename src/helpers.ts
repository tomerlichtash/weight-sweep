import { sweep, type Sweep, type SweepOptions } from './core/sweep.js';

const FLAGS = ['symbols', 'progress', 'paused'];

/** An attribute as the option it stands for: `"100 800"`, `"false"`, `"pass"`. Empty or `"true"`
 *  is the default, but for the ones in `FLAGS`, which are there or not. */
export const parse = (name: string, text: string | null) => {
  if (FLAGS.includes(name)) return text !== null && text !== 'false';
  if (!text || text === 'true') return undefined;
  if (text === 'false') return false;
  return name === 'weights'
    ? text
        .trim()
        .split(/[\s,]+/)
        .map(Number)
    : text;
};

/** Changes when the options need a new sweep. A new function does not: a component may make one
 *  every time it renders. Nor does `paused`, which a running sweep can take. */
const keyOf = (options: SweepOptions) =>
  JSON.stringify(options, (k, v) =>
    k === 'paused' ? undefined : typeof v === 'function' ? 'function' : v,
  );

/** A function that always runs the newest version of itself; anything else as it is. */
const newest = <T>(read: () => T): T => {
  const fn = read();
  if (typeof fn !== 'function') return fn;
  return ((...args: unknown[]) => (read() as typeof fn)(...args)) as T;
};

/** A sweep that takes new options as it runs, and starts over only for those that need it. */
export const follow = (el: HTMLElement, options: SweepOptions = {}) => {
  // A copy, and its key: the caller may change its own object in place.
  let now = { ...options };
  let key = keyOf(now);
  let running: Sweep;
  const start = () => {
    running = sweep(el, {
      ...now,
      wave: newest(() => now.wave),
      lens: newest(() => now.lens),
      onLens: newest(() => now.onLens),
    });
  };
  start();
  return {
    get sweep() {
      return running;
    },
    update(next: SweepOptions = {}) {
      const before = key;
      key = keyOf(next);
      if (key !== before) running.destroy();
      const { paused } = now;
      now = { ...next };
      if (key !== before) start();
      // Only when it changes: a pause() by hand is not undone by the next render.
      else if (!paused !== !now.paused) running[now.paused ? 'pause' : 'play']();
    },
    destroy: () => running.destroy(),
  };
};
