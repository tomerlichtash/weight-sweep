import { sweep, type SweepOptions } from '../core/sweep.js';

/** `{@attach swept({ wave: 'pass' })}`: sweeps the text of the element it is on. Svelte attaches
 *  it again when an option changes. */
export const swept = (options?: SweepOptions) => (el: HTMLElement) => sweep(el, options).destroy;
