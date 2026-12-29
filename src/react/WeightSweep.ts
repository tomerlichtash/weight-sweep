'use client';
import {
  createElement,
  useEffect,
  useLayoutEffect,
  useRef,
  type HTMLAttributes,
  type ReactElement,
} from 'react';
import type { SweepOptions } from '../core/sweep.js';
import { follow } from '../helpers.js';

export type WeightSweepProps = SweepOptions &
  HTMLAttributes<HTMLElement> & {
    /** The element to render. Default `span`. */
    as?: keyof HTMLElementTagNameMap;
  };

// React 18 warns about a layout effect on a server.
const useMounted = typeof document === 'undefined' ? useEffect : useLayoutEffect;

/** Sweeps its text. Not through `<weight-sweep>`: the tag splits a text from the server before
 *  React takes it over, and React would find it changed. An effect runs after that. */
export const WeightSweep = ({
  as = 'span',
  weights,
  grain,
  symbols,
  progress,
  paused,
  idle,
  wave,
  lens,
  touch,
  onLens,
  ...rest
}: WeightSweepProps): ReactElement => {
  const options = { weights, grain, symbols, progress, paused, idle, wave, lens, touch, onLens };
  const ref = useRef<HTMLElement>(null);
  const following = useRef<ReturnType<typeof follow>>(null);
  // Before the one that starts: on the first render there is nothing to update yet.
  useMounted(() => following.current?.update(options));
  useMounted(() => {
    const started = (following.current = follow(ref.current!, options));
    return () => {
      started.destroy();
      following.current = null;
    };
  }, [as]);
  return createElement(as, { ...rest, ref });
};
