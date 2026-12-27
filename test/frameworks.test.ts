// @vitest-environment happy-dom
// The README's recipes: text a framework updates after it was split.
import { act, createElement, StrictMode, useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeAll, expect, it } from 'vitest';
import { createApp, h, nextTick, reactive, type Directive } from 'vue';
import { sweep, type Sweep } from '../src/index.js';

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  Object.defineProperty(document, 'fonts', {
    value: Object.assign(new Set(), { load: () => Promise.resolve([]) }),
  });
});

const swept = (el: Element) =>
  [...el.querySelectorAll('.sweep-letter')].map((l) => l.textContent).join('');

it('React: mounts under StrictMode, follows new text, unmounts', async () => {
  const Swept = ({ name }: { name: string }) => {
    const ref = useRef<HTMLParagraphElement>(null);
    const s = useRef<Sweep>(null);
    useLayoutEffect(() => {
      s.current = sweep(ref.current!);
      return () => s.current!.destroy();
    }, []);
    useLayoutEffect(() => s.current!.refresh(), [name]);
    return createElement('p', { ref }, 'Hi ', name, '!');
  };
  const host = document.createElement('div');
  document.body.append(host);
  const root = createRoot(host);
  const render = (name: string) =>
    act(async () => root.render(createElement(StrictMode, null, createElement(Swept, { name }))));
  await render('Ada');
  expect(swept(host)).toBe('HiAda');
  await render('Grace');
  expect(swept(host)).toBe('HiGrace');
  expect(host.textContent).toBe('Hi Grace!');
  await act(async () => root.unmount());
  expect(host.innerHTML).toBe('');
});

it('Vue: a directive follows new text and unmounts', async () => {
  const live = new WeakMap<HTMLElement, Sweep>();
  const vSweep: Directive<HTMLElement> = {
    mounted: (el) => void live.set(el, sweep(el)),
    updated: (el, { value, oldValue }) => {
      if (value !== oldValue) live.get(el)!.refresh();
    },
    beforeUnmount: (el) => live.get(el)!.destroy(),
  };
  const { withDirectives } = await import('vue');
  const state = reactive({ text: 'one', other: 0 });
  const host = document.createElement('div');
  document.body.append(host);
  const app = createApp({
    render: () =>
      withDirectives(h('p', { title: String(state.other) }, state.text), [[vSweep, state.text]]),
  });
  app.mount(host);
  expect(swept(host)).toBe('one');
  const letter = host.querySelector('.sweep-letter');
  state.other = 1;
  await nextTick();
  expect(host.querySelector('p')!.title).toBe('1');
  expect(host.querySelector('.sweep-letter')).toBe(letter);
  state.text = 'two';
  await nextTick();
  expect(swept(host)).toBe('two');
  expect(host.textContent).toBe('two');
  app.unmount();
  expect(host.innerHTML).toBe('');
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
