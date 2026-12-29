import type { Sweep, SweepOptions } from '../core/sweep.js';
import { follow, parse } from '../helpers.js';

const NAMES = [
  'weights',
  'wave',
  'lens',
  'touch',
  'symbols',
  'progress',
  'paused',
  'idle',
] as const;
type Name = (typeof NAMES)[number];
type Options = Pick<SweepOptions, Name>;

// On a server there is no HTMLElement, and nothing to define.
const Base = globalThis.HTMLElement ?? (class {} as typeof HTMLElement);

/** `<weight-sweep>`: sweeps the text inside it for as long as it is on the page. Each option is a
 *  property, and an attribute for what text can say. The property wins. */
export class WeightSweepElement extends Base {
  static observedAttributes = NAMES;

  #props: Options = {};
  #following?: ReturnType<typeof follow>;
  #queued = false;

  /** The running sweep, to pause or refresh it. Undefined while off the page. */
  get sweep(): Sweep | undefined {
    return this.#following?.sweep;
  }

  get weights() {
    return this.#get('weights');
  }
  set weights(value) {
    this.#set('weights', value);
  }
  get wave() {
    return this.#get('wave');
  }
  set wave(value) {
    this.#set('wave', value);
  }
  get lens() {
    return this.#get('lens');
  }
  set lens(value) {
    this.#set('lens', value);
  }
  get touch() {
    return this.#get('touch');
  }
  set touch(value) {
    this.#set('touch', value);
  }

  get symbols() {
    return this.#get('symbols');
  }
  set symbols(value) {
    this.#set('symbols', value);
  }
  get progress() {
    return this.#get('progress');
  }
  set progress(value) {
    this.#set('progress', value);
  }
  get paused() {
    return this.#get('paused');
  }
  set paused(value) {
    this.#set('paused', value);
  }
  get idle() {
    return this.#get('idle');
  }
  set idle(value) {
    this.#set('idle', value);
  }

  connectedCallback() {
    NAMES.forEach((name) => this.#adopt(name));
    this.#following = follow(this, this.#options());
  }

  disconnectedCallback() {
    this.#following?.destroy();
    this.#following = undefined;
  }

  attributeChangedCallback() {
    this.#changed();
  }

  #get<N extends Name>(name: N) {
    return this.#props[name] ?? (parse(name, this.getAttribute(name)) as Options[N]);
  }

  #set<N extends Name>(name: N, value: Options[N]) {
    this.#props[name] = value;
    this.#changed();
  }

  #options(): Options {
    const { weights, wave, lens, touch, symbols, progress, paused, idle } = this;
    return { weights, wave, lens, touch, symbols, progress, paused, idle };
  }

  /** A property set before the element was defined hides the accessor of the class. */
  #adopt<N extends Name>(name: N) {
    if (!Object.hasOwn(this, name)) return;
    const value = this[name] as Options[N];
    delete (this as Options)[name];
    this.#props[name] = value;
  }

  /** Several may change at once: one update for all. */
  #changed() {
    if (this.#queued) return;
    this.#queued = true;
    queueMicrotask(() => {
      this.#queued = false;
      this.#following?.update(this.#options());
    });
  }
}

if (globalThis.customElements && !customElements.get('weight-sweep'))
  customElements.define('weight-sweep', WeightSweepElement);

declare global {
  interface HTMLElementTagNameMap {
    'weight-sweep': WeightSweepElement;
  }
}
