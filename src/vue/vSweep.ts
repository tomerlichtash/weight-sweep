import type { ObjectDirective } from 'vue';
import type { SweepOptions } from '../core/sweep.js';
import { follow } from '../helpers.js';

const following = new WeakMap<HTMLElement, ReturnType<typeof follow>>();

/** `v-sweep`, or `v-sweep="{ wave: 'pass' }"`: sweeps the text of the element it is on. */
export const vSweep: ObjectDirective<HTMLElement, SweepOptions | undefined> = {
  mounted: (el, { value }) => void following.set(el, follow(el, value)),
  updated: (el, { value }) => following.get(el)?.update(value),
  beforeUnmount: (el) => following.get(el)?.destroy(),
};
