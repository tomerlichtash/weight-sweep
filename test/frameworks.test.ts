// @vitest-environment happy-dom
// The README's recipes: text a framework updates after it was split.
import { act, createElement, StrictMode, type ReactElement, type ReactNode } from 'react';
import { createRoot, hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { beforeAll, expect, it, vi } from 'vitest';
import { createApp, createTextVNode, h, nextTick, reactive, withDirectives } from 'vue';
import '../src/element/WeightSweepElement.js';
import { sweep } from '../src/core/sweep.js';
import { follow } from '../src/helpers.js';
import { WeightSweep } from '../src/react/WeightSweep.js';
import { swept } from '../src/svelte/swept.js';
import { vSweep } from '../src/vue/vSweep.js';

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  Object.defineProperty(document, 'fonts', {
    value: Object.assign(new Set(), { load: () => Promise.resolve([]) }),
  });
});

const lettersOf = (el: Element) =>
  [...el.querySelectorAll('.sweep-letter')].map((l) => l.textContent).join('');

const tag = 'weight-sweep';
const box = () => {
  const host = document.createElement('div');
  document.body.append(host);
  return host;
};

const texts = [
  ['one text', (n: string) => [`Hi ${n}!`]],
  ['several texts', (n: string) => ['Hi ', n, '!']],
  ['an element', (n: string) => ['Hi ', createElement('b', { key: 'b' }, n)]],
] as const;
const views = {
  tag: (children: readonly ReactNode[]) =>
    createElement('h1', null, createElement(tag, null, ...children)),
  component: (children: readonly ReactNode[]) =>
    createElement(WeightSweep, { as: 'h1' }, ...children),
};

for (const [how, view] of Object.entries(views))
  for (const [name, children] of texts)
    it(`React, ${how}, ${name}: StrictMode, new text, unmount`, async () => {
      const host = box();
      const root = createRoot(host);
      const render = (n: string) =>
        act(async () => root.render(createElement(StrictMode, null, view(children(n)))));
      for (const n of ['Ada', 'Grace', 'Joan']) {
        await render(n);
        expect(lettersOf(host)).toBe(`Hi${n}`);
        expect(host.textContent).toMatch(new RegExp(`^Hi ${n}!?$`));
      }
      await act(async () => root.unmount());
      expect(host.innerHTML).toBe('');
    });

/** Takes over what the server rendered, then changes the text. Returns what React complained of. */
const hydrate = async (view: (n: string) => ReactElement) => {
  const host = box();
  host.innerHTML = renderToString(view('Ada'));
  await Promise.resolve();
  const errors: unknown[] = [];
  const log = vi.spyOn(console, 'error').mockImplementation((...a) => void errors.push(a));
  let root!: Root;
  await act(async () => {
    root = hydrateRoot(host, view('Ada'), { onRecoverableError: (e) => errors.push(e) });
  });
  log.mockRestore();
  expect(lettersOf(host)).toBe('HiAda');
  await act(async () => root.render(view('Grace')));
  expect(lettersOf(host)).toBe('HiGrace');
  await act(async () => root.unmount());
  expect(host.innerHTML).toBe('');
  return errors;
};

for (const [name, children] of texts)
  it(`React, component, ${name}: rendered on the server`, async () => {
    expect(await hydrate((n) => views.component(children(n)))).toEqual([]);
  });

it('React, tag: rendered on the server, one text needs suppressHydrationWarning', async () => {
  const quiet = (n: string) => createElement(tag, { suppressHydrationWarning: true }, `Hi ${n}`);
  expect(await hydrate(quiet)).toEqual([]);
  // The tag splits before React looks. React says so, renders again, and it works.
  expect(await hydrate((n) => views.tag(texts[1][1](n)))).toHaveLength(1);
});

for (const [how, type] of [
  ['tag', tag],
  ['component', WeightSweep],
] as const)
  it(`React, ${how}: a new function on every render does not start over, a new name does`, async () => {
    const host = box();
    const root = createRoot(host);
    const render = (props: object) =>
      act(async () => root.render(createElement(type as string, props, 'text')));
    await render({ wave: () => 0, className: 'a' });
    const letter = host.querySelector('.sweep-letter');
    await render({ wave: () => 1, className: 'b' });
    expect(host.querySelector('.b .sweep-letter')).toBe(letter);
    await render({ wave: 'pass' });
    expect(host.querySelector('.sweep-letter')).not.toBe(letter);
    await act(async () => root.unmount());
  });

it('the tag takes a property set before it was defined', async () => {
  const el = document.createElement(tag);
  Object.defineProperty(el, 'wave', { value: 'pass', configurable: true });
  document.body.append(el);
  expect(Object.hasOwn(el, 'wave')).toBe(false);
  expect(el.wave).toBe('pass');
  el.remove();
});

it('follow runs the newest function, and starts over for options changed in place', () => {
  const el = document.createElement('p');
  el.textContent = 'text';
  document.body.append(el);
  const seen: string[] = [];
  const options = { onLens: () => void seen.push('old'), weights: [100, 700] as [number, number] };
  const following = follow(el, options);
  const first = following.sweep;
  following.update({ ...options, onLens: () => void seen.push('new') });
  expect(following.sweep).toBe(first);
  el.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
  expect(seen).toEqual(['new']);
  options.weights[0] = 200;
  following.update(options);
  expect(following.sweep).not.toBe(first);
  expect(el.style.getPropertyValue('--sweep-w')).toBe('200');
  following.destroy();
  expect(el.outerHTML).toBe('<p>text</p>');
});

it('Vue, directive: new text, new options, unmount', async () => {
  const state = reactive({ text: 'one', wave: undefined as 'pass' | undefined });
  const host = box();
  const app = createApp({
    render: () =>
      withDirectives(h('p', ['a ', h('b', state.text)]), [
        [vSweep, { wave: state.wave, lens: () => 0 }],
      ]),
  });
  app.mount(host);
  expect(lettersOf(host)).toBe('aone');
  const letter = host.querySelector('.sweep-letter');
  state.text = 'two';
  await nextTick();
  await Promise.resolve();
  expect(lettersOf(host)).toBe('atwo');
  expect(letter!.isConnected).toBe(false);
  const next = host.querySelector('.sweep-letter');
  Object.assign(state, { text: 'three', wave: 'pass' });
  await nextTick();
  expect(lettersOf(host)).toBe('athree');
  expect(next!.isConnected).toBe(false);
  app.unmount();
  expect(host.textContent).toBe('');
});

it('Svelte, attachment: sweeps, and puts the element back', () => {
  const el = document.createElement('p');
  el.textContent = 'text';
  document.body.append(el);
  const detach = swept({ wave: 'pass' })(el);
  expect(lettersOf(el)).toBe('text');
  detach();
  expect(el.outerHTML).toBe('<p>text</p>');
});

it('Vue, tag: follows new text, one or several, and unmounts', async () => {
  const state = reactive({ text: 'one', other: 0 });
  const host = box();
  const app = createApp({
    render: () => [
      h('p', { title: String(state.other) }, [h(tag, state.text)]),
      h('p', [h(tag, [createTextVNode('a '), h('b', state.text), createTextVNode(state.text)])]),
    ],
  });
  app.mount(host);
  const both = () => [...host.querySelectorAll('p')].map(lettersOf);
  expect(both()).toEqual(['one', 'aoneone']);
  const letter = host.querySelector('.sweep-letter');
  state.other = 1;
  await nextTick();
  expect(host.querySelector('.sweep-letter')).toBe(letter);
  for (const text of ['two', 'three']) {
    state.text = text;
    await nextTick();
    await Promise.resolve();
    expect(both()).toEqual([text, `a${text}${text}`]);
  }
  app.unmount();
  expect(host.textContent).toBe('');
});

it('the tag reads its attributes and refuses a name it does not know', async () => {
  const host = box();
  host.innerHTML = '<weight-sweep weights="200, 700" lens="false" wave="pass">text</weight-sweep>';
  const el = host.querySelector(tag)!;
  expect([el.weights, el.lens, el.wave]).toEqual([[200, 700], false, 'pass']);
  expect(el.style.getPropertyValue('--sweep-w')).toBe('200');
  el.setAttribute('weights', '300 700');
  await Promise.resolve();
  expect(el.style.getPropertyValue('--sweep-w')).toBe('300');
  el.remove();
  expect(el.innerHTML).toBe('text');
  expect(() => sweep(host, { wave: 'pas' as 'pass' })).toThrow(/no wave "pas"/);
});

it('the tag sweeps symbols when the attribute is there', async () => {
  const host = box();
  const el = document.createElement(tag);
  el.textContent = 'a, b!';
  host.append(el);
  expect([el.symbols, lettersOf(host)]).toEqual([false, 'ab']);
  el.toggleAttribute('symbols', true);
  await Promise.resolve();
  expect([el.symbols, lettersOf(host)]).toEqual([true, 'a,b!']);
  el.setAttribute('symbols', 'false');
  await Promise.resolve();
  expect(lettersOf(host)).toBe('ab');
  el.remove();
});

it('progress marks the element while it is on, and leaves nothing behind', async () => {
  const host = box();
  const el = document.createElement(tag);
  el.textContent = 'text';
  host.append(el);
  const seen = () => [
    el.progress,
    el.hasAttribute('data-sweep-progress'),
    el.style.getPropertyValue('--sweep-span'),
  ];
  expect(seen()).toEqual([false, false, '']);
  el.toggleAttribute('progress', true);
  await Promise.resolve();
  expect(seen()).toEqual([true, true, '700']);
  el.removeAttribute('progress');
  await Promise.resolve();
  expect(seen()).toEqual([false, false, '']);
  el.progress = true;
  await Promise.resolve();
  el.remove();
  expect(host.innerHTML + el.outerHTML).toBe(`<${tag}>text</${tag}>`);
});

it('React: progress is an option, not an attribute of the element', async () => {
  const host = box();
  const root = createRoot(host);
  await act(async () => root.render(createElement(WeightSweep, { progress: true }, 'text')));
  expect(host.querySelector('[data-sweep-progress]')).not.toBeNull();
  expect(host.querySelector('[progress]')).toBeNull();
  await act(async () => root.unmount());
});

it('idle is an option of the tag and of React, and a name it does not know is refused', async () => {
  const host = box();
  host.innerHTML = `<${tag} idle="own" paused>text</${tag}>`;
  const el = host.querySelector(tag)!;
  // No weight of ours on the element: its letters take the page's.
  expect([el.idle, el.style.getPropertyValue('--sweep-w')]).toEqual(['own', 'initial']);
  el.removeAttribute('idle');
  await Promise.resolve();
  expect([el.idle, el.style.getPropertyValue('--sweep-w')]).toEqual([undefined, '100']);
  el.remove();

  const root = createRoot(host);
  await act(async () => root.render(createElement(WeightSweep, { idle: 'own' }, 'text')));
  expect(host.querySelector('[idle]')).toBeNull();
  expect(host.querySelector<HTMLElement>('[data-sweep]')!.style.cssText).toContain('initial');
  await act(async () => root.unmount());
  expect(() => sweep(host, { idle: 'rest' as 'own' })).toThrow(/no idle "rest"/);
});

it('React: symbols is an option, not an attribute of the element', async () => {
  const host = box();
  const root = createRoot(host);
  await act(async () => root.render(createElement(WeightSweep, { symbols: true }, 'a, b!')));
  expect(lettersOf(host)).toBe('a,b!');
  expect(host.querySelector('[symbols]')).toBeNull();
  await act(async () => root.unmount());
});

it('paused stops and starts the running sweep, and does not start it over', async () => {
  const host = box();
  const el = document.createElement(tag);
  el.textContent = 'text';
  el.toggleAttribute('paused', true);
  host.append(el);
  const { sweep } = el;
  expect(el.dataset.sweep).toBe('still');
  el.removeAttribute('paused');
  await Promise.resolve();
  expect([el.dataset.sweep, el.sweep]).toEqual(['wave', sweep]);
  el.paused = true;
  await Promise.resolve();
  expect([el.dataset.sweep, el.sweep]).toEqual(['still', sweep]);
  // Another option starts it over, still paused.
  el.wave = 'pass';
  await Promise.resolve();
  expect(el.sweep).not.toBe(sweep);
  expect(el.dataset.sweep).toBe('still');
  el.remove();
});

it('React: paused is an option, and a pause() by hand outlives a render', async () => {
  const host = box();
  const root = createRoot(host);
  const show = (props: object) =>
    act(async () => root.render(createElement(WeightSweep, props, 'text')));
  await show({ paused: true });
  const el = host.querySelector<HTMLElement>('[data-sweep]')!;
  expect([el.dataset.sweep, el.hasAttribute('paused')]).toEqual(['still', false]);
  await show({ paused: false });
  expect(el.dataset.sweep).toBe('wave');
  await act(async () => root.unmount());

  const p = document.createElement('p');
  p.textContent = 'text';
  host.append(p);
  const following = follow(p, { onLens: () => {} });
  following.sweep.pause();
  following.update({ onLens: () => {} });
  expect(p.dataset.sweep).toBe('still');
  following.destroy();
});

it('what a translator does inside a word is left alone', async () => {
  const el = document.createElement('p');
  el.textContent = 'text';
  document.body.append(el);
  const s = sweep(el);
  const letter = el.querySelector('.sweep-letter')!;
  letter.textContent = 'x';
  await Promise.resolve();
  expect(el.querySelector('.sweep-letter')).toBe(letter);
  s.destroy();
});

it('destroy leaves no trace, and the element can be swept again', () => {
  const el = document.createElement('p');
  el.innerHTML = 'some <b>text</b>';
  document.body.append(el);
  const html = el.outerHTML;
  const s = sweep(el);
  expect(() => sweep(el)).toThrow(/already/);
  s.destroy();
  expect(el.outerHTML).toBe(html);
  sweep(el).destroy();
});
