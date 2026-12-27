// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { split } from '../src/core/text.js';

const p = (html: string) => {
  const el = document.createElement('p');
  el.innerHTML = html;
  document.body.append(el);
  return el;
};

describe('split', () => {
  it('makes words of letters, links included, punctuation left as text', () => {
    const el = p('ab, <a>cd</a>');
    expect(split(el).letters.map((l) => l.textContent)).toEqual(['a', 'b', 'c', 'd']);
    expect(el.textContent).toBe('ab, cd');
  });
  it('makes letters of punctuation and symbols too, when asked', () => {
    const el = p('a, <b>&lt;5%</b>!');
    expect(split(el, true).letters.map((l) => l.textContent)).toEqual([...'a,<5%!']);
    expect(el.textContent).toBe('a, <5%!');
  });
  it('keeps a letter with its marks whole', () => {
    expect(split(p('e\u0301x \u05D0\u05B8')).letters.map((l) => l.textContent)).toEqual([
      'e\u0301',
      'x',
      '\u05D0\u05B8',
    ]);
  });
  it('restores the same nodes in the same order', () => {
    const html = 'a<!--x--><a>li nk</a><!--y-->, more  <b>text</b><br>end';
    const el = p(html);
    const before = [...el.childNodes];
    const { restore } = split(el);
    expect(el.innerHTML).not.toBe(html);
    restore();
    expect(el.innerHTML).toBe(html);
    expect([...el.childNodes].every((n, i) => n === before[i])).toBe(true);
  });
});
