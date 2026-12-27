import { describe, expect, it } from 'vitest';
import { aura, pass, peak, shuffle, shuffled } from '../src/core/motion.js';

const letter = (order: number, count = 50) => ({ index: 0, count, order, x: 0, y: 0 });

describe('shuffled', () => {
  const wave = shuffled({ step: 100, rise: 900, fall: 2200 });
  const cycle = 49 * 100 + 900 + 2200;
  it('rests before the crest, peaks after the rise, rests again after the fall', () => {
    expect(wave(letter(10), 999)).toBe(0);
    expect(wave(letter(10), 1000 + 900)).toBeCloseTo(1);
    expect(wave(letter(10), 1000 + 900 + 2200)).toBe(0);
  });
  it('starts with every letter at rest', () => {
    for (let i = 0; i < 50; i++) expect(wave(letter(i), 0)).toBe(0);
  });
  it('repeats', () => {
    expect(wave(letter(49), cycle * 3 + 4900 + 450)).toBeCloseTo(0.5);
  });
});

describe('shapes', () => {
  it('peak is highest at the pointer and rests at its reach', () => {
    expect(peak(0, 100)).toBe(1);
    expect(peak(50, 100)).toBeCloseTo(0.5);
    expect(peak(200, 100)).toBe(0);
  });
  it('aura rests under the touch, peaks on the ring, rests beyond it', () => {
    expect(aura(0, 100)).toBe(0);
    expect(aura(50, 100)).toBeCloseTo(1);
    expect(aura(200, 100)).toBe(0);
  });
});

it('shuffle returns every place once', () => {
  expect(shuffle(50).sort((a, b) => a - b)).toEqual(Array.from({ length: 50 }, (_, i) => i));
});

describe('pass', () => {
  const at = (index: number, count: number, ms: number) =>
    pass({ index, count, order: 0, x: 0, y: 0 }, ms);
  /** How long a letter in the middle is off rest, as the crest goes over it once. */
  const lit = (count: number) => {
    let ms = 0;
    for (let t = 0; t < Math.max(900, (count + 5) * 45); t++)
      if (at(count >> 1, count, t) > 0) ms++;
    return ms;
  };

  it('goes over a long text no faster than over a short one', () => {
    expect(lit(100)).toBeGreaterThan(250);
    expect(Math.abs(lit(100) - lit(30))).toBeLessThan(5);
  });

  it('takes its time over a very short one', () => {
    expect(lit(2)).toBeGreaterThan(250);
  });

  it('reaches both ends', () => {
    const top = (i: number) => Math.max(...Array.from({ length: 9000 }, (_, t) => at(i, 40, t)));
    expect(top(0)).toBeCloseTo(1, 1);
    expect(top(39)).toBeCloseTo(1, 1);
  });
});
